// accounts.js — Rally. accounts: profiles, hours, levels, achievements, inbox,
// sponsor posts, sign-ups, mutual ratings and bans.
// SERVER ONLY. Used by the local helper and the Vercel function api/account.js.
//
// Safety rules:
//  • No real names, emails, phone numbers or addresses are kept about people.
//    A person is known only by a random code made on their device. Other people
//    only ever see a "public id" made from it, plus nickname, picture, level,
//    tags and (if not hidden) rating. Never the ZIP code, city or age.
//  • Bios, nicknames and posts pass word rules AND OpenAI's safety check.
//    Profile pictures pass OpenAI's picture safety check and must not show a
//    real person. Nothing is posted unchecked: if the AI can't be reached, the
//    answer is "try again later".
//  • Sponsor posts: the address must be a real public place (not a home), and the
//    AI checks the place and the post for danger. A dangerous post is thrown
//    away and the sponsor is banned for 2 weeks.
//  • Hours only count with a scanned, signed hours sheet (checked by AI; the
//    picture is NOT kept, and a sheet can only be used once) or a sponsor's
//    confirmation. Hours are capped by the place's hours range.
//  • No messages between people. The inbox only gets messages from Rally.

const crypto = require('crypto');
const store = require('./store');
const { ruleProblem, postProblem } = require('./moderate');
const { moderate, askJSON } = require('./ai');
const { levelInfo, LEVEL_FRAMES, SPECIAL_FRAMES, ACHIEVEMENTS, unlockedAchievements } = require('./progress');
const nearby = require('./nearby');
const KINDS = require('../src/data/places.json');

const BAN_SECONDS = 14 * 24 * 60 * 60;
const BAN_MESSAGE = 'You were banned for 2 weeks for falsely using the app.';
const WRITES_PER_HOUR = 40;
const AI_CHECKS_PER_HOUR = 12;
const BIO_MAX = 500;
const ROLES = ['student', 'adult', 'sponsor'];
const AGE_GROUPS = { '11-12': [11, 12], '13-14': [13, 14], '15-17': [15, 17] };
const MAX_IMAGE_CHARS = 1_600_000; // about 1.2 MB picture

class UserError extends Error {
  constructor(message, extra = {}) {
    super(message);
    this.extra = extra;
  }
}

// ---------- small helpers ----------

const now = () => Date.now();
const newId = () => crypto.randomBytes(6).toString('hex');
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const publicId = (device) => hash(`rally-public:${device}`).slice(0, 16);
const toObj = (arr) => {
  const o = {};
  for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = arr[i + 1];
  return o;
};
const parse = (t) => {
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
};
const clean = (t, max) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, max);
const cleanLong = (t, max) =>
  String(t == null ? '' : t)
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
const num = (v) => (v === '' || v == null ? NaN : Number(v));
const halfHours = (h) => Math.round(h * 2) / 2;
// A date (YYYY-MM-DD) some days from today. The server runs on UTC time, but
// people are in US time zones, so "today" checks allow one day either way.
const dayFromNow = (n) => new Date(now() + n * 86400000).toISOString().slice(0, 10);

function cleanDevice(d) {
  const v = String(d || '');
  if (!/^[a-z0-9-]{8,40}$/.test(v)) throw new UserError('Something went wrong with this device. Please restart the app.');
  return v;
}

async function overLimit(pid, kind, max) {
  const k = `rl:${kind}:${pid}:${Math.floor(now() / 3600000)}`;
  const [n] = await store.run([['INCR', k], ['EXPIRE', k, 3600]]);
  return n > max;
}

async function aiSafe(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e.name === 'KeygenError') throw e;
    throw new UserError('Rally. couldn’t run its safety check right now, so nothing was changed. Please try again in a minute.', { status: 'unavailable', log: e.message });
  }
}

// ---------- accounts ----------

async function getUser(pid) {
  const [h] = await store.run([['HGETALL', `user:${pid}`]]);
  const u = toObj(h);
  return u.role ? u : null;
}

async function banInfo(pid) {
  const [reason, ttl] = await store.run([['GET', `ban:${pid}`], ['TTL', `ban:${pid}`]]);
  if (!reason) return null;
  return { reason, until: now() + Math.max(0, Number(ttl)) * 1000, message: BAN_MESSAGE };
}

async function sendInbox(pid, msg) {
  const m = { id: newId(), at: now(), ...msg };
  await store.run([['LPUSH', `inbox:${pid}`, JSON.stringify(m)], ['LTRIM', `inbox:${pid}`, 0, 99]]);
  return m;
}

function statsOf(u, extra) {
  return {
    hours: Number(u.hours10 || 0) / 10,
    sheets: Number(u.sheets || 0),
    confirms: Number(u.confirms || 0),
    bestRating: Number(u.bestRating || 0),
    places: extra.places,
    kinds: extra.kinds,
  };
}

async function extras(pid) {
  const [places, kinds, ach] = await store.run([['SCARD', `vplaces:${pid}`], ['SCARD', `vkinds:${pid}`], ['SMEMBERS', `ach:${pid}`]]);
  return { places: Number(places), kinds: Number(kinds), ach: ach || [] };
}

function ratingOf(u) {
  const count = Number(u.ratingCount || 0);
  return { rating: count ? Math.round((Number(u.ratingSum) / count) * 10) / 10 : 0, count };
}

// Checks for new levels and achievements and tells the person in their inbox.
async function celebrate(pid, beforeHours) {
  const u = await getUser(pid);
  if (!u) return;
  const ex = await extras(pid);
  const stats = statsOf(u, ex);
  const had = new Set(ex.ach);
  const fresh = unlockedAchievements(stats).filter((id) => !had.has(id));
  const cmds = [];
  for (const id of fresh) {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    cmds.push(['SADD', `ach:${pid}`, id]);
    const frame = a.frame ? ` and the “${SPECIAL_FRAMES[a.frame].name}” profile frame` : '';
    await sendInbox(pid, { type: 'achievement', icon: a.icon, title: `Achievement unlocked: ${a.name}`, body: `${a.desc} You earned the “${a.tag}” tag${frame}. Pick it in your profile.` });
  }
  if (fresh.length && !u.tag) cmds.push(['HSET', `user:${pid}`, 'tag', ACHIEVEMENTS.find((x) => x.id === fresh[fresh.length - 1]).tag]);
  if (cmds.length) await store.run(cmds);
  const before = levelInfo(beforeHours).level;
  const after = levelInfo(stats.hours).level;
  if (after > before) {
    await sendInbox(pid, { type: 'level', icon: 'trending-up', title: `Level up! You’re now Level ${after}`, body: `You unlocked the ${LEVEL_FRAMES[after].name} profile frame. Keep it up!` });
  }
}

// What the app shows for anyone (no ZIP, city, age or bio-free personal info).
function publicCard(pid, u, ex, avatar) {
  const hours = Number(u.hours10 || 0) / 10;
  const r = ratingOf(u);
  const earned = new Set(ex.ach);
  const frames = ACHIEVEMENTS.filter((a) => a.frame && earned.has(a.id)).map((a) => a.frame);
  const frame = u.frame && u.frame !== 'level' && frames.includes(u.frame) ? u.frame : 'level';
  return {
    pid,
    role: u.role,
    nickname: u.nickname,
    bio: u.bio || '',
    avatar: avatar || '',
    level: u.role === 'sponsor' ? null : levelInfo(hours).level,
    frame,
    tag: u.tag && ACHIEVEMENTS.some((a) => a.tag === u.tag && earned.has(a.id)) ? u.tag : '',
    badges: ACHIEVEMENTS.filter((a) => earned.has(a.id)).map((a) => ({ id: a.id, name: a.name, icon: a.icon })),
    rating: u.hideRating === '1' ? null : r,
  };
}

async function me(pid) {
  const u = await getUser(pid);
  const ban = await banInfo(pid);
  if (!u) return { status: 'ok', account: null, ban };
  const ex = await extras(pid);
  const [avatar, inbox, seen, hoursLog] = await store.run([
    ['GET', `avatar:${pid}`],
    ['LRANGE', `inbox:${pid}`, 0, 99],
    ['GET', `inboxseen:${pid}`],
    ['LRANGE', `hours:${pid}`, 0, 199],
  ]);
  const unread = (inbox || []).map(parse).filter((m) => m && m.at > Number(seen || 0)).length;
  const hours = Number(u.hours10 || 0) / 10;
  return {
    status: 'ok',
    ban,
    account: {
      ...publicCard(pid, u, ex, avatar),
      ageGroup: u.ageGroup || '',
      hideRating: u.hideRating === '1',
      myRating: ratingOf(u),
      hours,
      levelInfo: levelInfo(hours),
      achievements: ACHIEVEMENTS.map((a) => ({ id: a.id, name: a.name, desc: a.desc, icon: a.icon, tag: a.tag, frame: a.frame || null, earned: ex.ach.includes(a.id) })),
      hoursLog: (hoursLog || []).map(parse).filter(Boolean),
      unread,
      stats: statsOf(u, ex),
    },
  };
}

async function setup(pid, body) {
  const role = String(body.role || '');
  if (!ROLES.includes(role)) throw new UserError('Please pick Student, Adult or Sponsor.');
  const nickname = clean(body.nickname, 20);
  if (nickname.length < 2) throw new UserError('Your nickname needs at least 2 letters.');
  const problem = ruleProblem(nickname);
  if (problem) throw new UserError(problem);
  let ageGroup = '';
  if (role === 'student') {
    ageGroup = String(body.ageGroup || '');
    if (!AGE_GROUPS[ageGroup]) throw new UserError('Please pick your age group.');
  }
  const old = await getUser(pid);
  await store.run([['HSET', `user:${pid}`, 'role', role, 'nickname', nickname, 'ageGroup', ageGroup, 'created', old ? old.created : String(now())]]);
  if (!old) {
    await sendInbox(pid, {
      type: 'news',
      icon: 'sparkles',
      title: 'Welcome to Rally.!',
      body:
        role === 'sponsor'
          ? 'Post volunteer opportunities in the Post tab. Every post is checked for safety before it goes live. You can confirm volunteers’ hours and rate them after they help.'
          : 'Find places to help, then log your hours by scanning your signed hours sheet or getting a sponsor to confirm them. Hours unlock levels, frames and achievements!',
    });
  }
  return me(pid);
}

async function updateProfile(pid, body) {
  const u = await getUser(pid);
  if (!u) throw new UserError('Please finish setting up first.');
  const cmds = [];
  if (body.bio !== undefined) {
    const bio = cleanLong(body.bio, BIO_MAX + 1);
    if (bio.length > BIO_MAX) throw new UserError(`Your bio can be up to ${BIO_MAX} characters.`);
    if (bio) {
      const problem = ruleProblem(bio);
      if (problem) throw new UserError(problem);
      if (await overLimit(pid, 'ai', AI_CHECKS_PER_HOUR)) throw new UserError('Too many changes. Please wait an hour.');
      const mod = await aiSafe(() => moderate(bio));
      if (mod.flagged) throw new UserError('That bio isn’t allowed. Please keep it kind and safe.');
    }
    cmds.push(['HSET', `user:${pid}`, 'bio', bio]);
  }
  if (body.hideRating !== undefined) cmds.push(['HSET', `user:${pid}`, 'hideRating', body.hideRating ? '1' : '0']);
  if (body.frame !== undefined) {
    const f = String(body.frame);
    const ex = await extras(pid);
    const ok = f === 'level' || ACHIEVEMENTS.some((a) => a.frame === f && ex.ach.includes(a.id));
    if (!ok) throw new UserError('You haven’t unlocked that frame yet.');
    cmds.push(['HSET', `user:${pid}`, 'frame', f]);
  }
  if (body.tag !== undefined) {
    const t = String(body.tag);
    const ex = await extras(pid);
    const ok = t === '' || ACHIEVEMENTS.some((a) => a.tag === t && ex.ach.includes(a.id));
    if (!ok) throw new UserError('You haven’t unlocked that tag yet.');
    cmds.push(['HSET', `user:${pid}`, 'tag', t]);
  }
  if (cmds.length) await store.run(cmds);
  return me(pid);
}

// Profile picture: a small JPEG (the app shrinks it first), or a built-in one.
async function setAvatar(pid, body) {
  const u = await getUser(pid);
  if (!u) throw new UserError('Please finish setting up first.');
  if (body.preset !== undefined) {
    const p = String(body.preset);
    if (!/^preset:[a-z-]{2,30}$/.test(p) && p !== '') throw new UserError('Unknown picture.');
    await store.run([p ? ['SET', `avatar:${pid}`, p] : ['DEL', `avatar:${pid}`]]);
    return me(pid);
  }
  const image = String(body.image || '');
  if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image)) throw new UserError('Please choose a picture.');
  if (image.length > 400_000) throw new UserError('That picture is too big. Please try another one.');
  if (await overLimit(pid, 'ai', AI_CHECKS_PER_HOUR)) throw new UserError('Too many tries. Please wait an hour.');
  const mod = await aiSafe(() => moderate({ image }));
  if (mod.flagged) throw new UserError('That picture isn’t allowed. Please choose a safe picture.');
  const look = await aiSafe(() =>
    askJSON(
      'You check profile pictures for a volunteering app used by kids aged 11-17. Answer in JSON: {"showsRealPerson": boolean, "safe": boolean, "reason": string}. showsRealPerson is true if the picture is a photo that shows a real human (a face, selfie, body, or a group of people), even partly. Cartoons, drawings, emojis, pets, nature, objects and logos are fine. safe is false for anything violent, scary, sexual, hateful, about drugs/alcohol/weapons, or showing personal info like a name, school, address or phone number. reason is a few friendly words.',
      'Check this profile picture.',
      image
    )
  );
  if (look.showsRealPerson) throw new UserError('Please don’t use a photo of yourself or any real person. Pick a pet, a drawing, nature, or something you like.');
  if (look.safe === false) throw new UserError('That picture isn’t allowed. Please choose a safe picture.');
  await store.run([['SET', `avatar:${pid}`, image]]);
  return me(pid);
}

async function publicProfiles(pids) {
  const list = [...new Set((pids || []).map(String).filter((p) => /^[a-f0-9]{16}$/.test(p)))].slice(0, 60);
  const out = {};
  for (const p of list) {
    const u = await getUser(p);
    if (!u) continue;
    const ex = await extras(p);
    const [avatar] = await store.run([['GET', `avatar:${p}`]]);
    out[p] = publicCard(p, u, ex, avatar);
  }
  return out;
}

async function inbox(pid) {
  const [list, seen] = await store.run([['LRANGE', `inbox:${pid}`, 0, 99], ['GET', `inboxseen:${pid}`], ['SET', `inboxseen:${pid}`, String(now())]]);
  return { status: 'ok', lastSeen: Number(seen || 0), messages: (list || []).map(parse).filter(Boolean) };
}

// ---------- hours ----------

function rangeForKind(kindId) {
  const k = KINDS.find((x) => x.id === kindId);
  return k ? [k.hoursMin, k.hoursMax] : [1, 4];
}

async function addHours(pid, entry) {
  const u = await getUser(pid);
  const before = Number(u.hours10 || 0) / 10;
  const e = { id: newId(), at: now(), ...entry };
  const placeKey = clean(e.place, 100).toLowerCase();
  await store.run([
    ['LPUSH', `hours:${pid}`, JSON.stringify(e)],
    ['LTRIM', `hours:${pid}`, 0, 499],
    ['HINCRBY', `user:${pid}`, 'hours10', Math.round(e.hours * 10)],
    ['HINCRBY', `user:${pid}`, e.how === 'sheet' ? 'sheets' : 'confirms', 1],
    ['SADD', `vplaces:${pid}`, placeKey],
    ['SADD', `vkinds:${pid}`, e.kind || 'other'],
  ]);
  await sendInbox(pid, {
    type: 'hours',
    icon: 'time',
    title: `+${e.hours} hour${e.hours === 1 ? '' : 's'} added`,
    body: `${e.hours} hour${e.hours === 1 ? '' : 's'} at ${e.place} ${e.how === 'sheet' ? 'from your signed hours sheet' : 'confirmed by the sponsor'}. Total: ${Math.round((before + e.hours) * 10) / 10} hours.`,
  });
  await celebrate(pid, before);
}

// A photo of a filled-out, signed service-learning (SSL) hours sheet.
// The picture is checked by AI and NOT kept. The same sheet can't be used twice.
async function scanSheet(pid, body) {
  const u = await getUser(pid);
  if (!u) throw new UserError('Please finish setting up first.');
  if (u.role === 'sponsor') throw new UserError('Only volunteers log hours.');
  const image = String(body.image || '');
  if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(image)) throw new UserError('Please take a picture of your hours sheet.');
  if (image.length > MAX_IMAGE_CHARS) throw new UserError('That picture is too big. Please try again.');

  // Which place: one of my sign-ups, or a place I typed/picked.
  let place;
  let kind = 'other';
  let range;
  let listing = null;
  if (body.listingId) {
    listing = await getListing(String(body.listingId));
    if (!listing) throw new UserError('That post isn’t available anymore.');
    const [signed, done] = await store.run([['SISMEMBER', `signups:${listing.id}`, pid], ['HGET', `confirmed:${listing.id}`, pid]]);
    if (!Number(signed)) throw new UserError('You didn’t sign up for that one.');
    if (done) throw new UserError('Hours for that one are already added.');
    place = listing.title;
    kind = listing.category;
    range = [listing.hoursMin, listing.hoursMax];
  } else {
    place = clean(body.place, 100);
    if (place.length < 2) throw new UserError('Please type where you volunteered.');
    const problem = ruleProblem(place);
    if (problem) throw new UserError(problem);
    kind = KINDS.some((k) => k.id === body.kind) ? body.kind : 'other';
    range = rangeForKind(kind);
  }

  const imageHash = hash(image);
  const [used] = await store.run([['EXISTS', `sheet:${imageHash}`]]);
  if (Number(used)) throw new UserError('This hours sheet was already used.');
  if (await overLimit(pid, 'ai', AI_CHECKS_PER_HOUR)) throw new UserError('Too many scans. Please wait an hour.');

  const mod = await aiSafe(() => moderate({ image }));
  if (mod.flagged) throw new UserError('That picture isn’t allowed.');
  const today = dayFromNow(0);
  const r = await aiSafe(() =>
    askJSON(
      `You check photos of student service-learning (SSL) / volunteer hours verification sheets. Today is ${today}. Answer ONLY in JSON: {"isHoursSheet": boolean, "filledOut": boolean, "signedBySupervisor": boolean, "organization": string, "date": "YYYY-MM-DD or empty", "hours": number, "problem": string}. isHoursSheet: the photo shows a real paper or printed form for recording volunteer/service hours (not a screenshot of this app, not a blank template, not random paper). filledOut: the hours and activity are written in. signedBySupervisor: there is a supervisor/sponsor signature. organization: the organization's name as written. hours: the total hours written on the sheet (0 if unclear). Do NOT copy any person's name, school, address, phone or email into the answer. problem: a few friendly words if something is wrong, else "".`,
      `The volunteer says this sheet is for: ${place}.`,
      image
    )
  );
  const written = Number(r.hours);
  if (!r.isHoursSheet) throw new UserError('That doesn’t look like a volunteer hours sheet. Take a clear picture of the whole sheet.');
  if (!r.filledOut || !(written > 0)) throw new UserError('The sheet needs the hours filled in. Fill it out, then scan it again.');
  if (!r.signedBySupervisor) throw new UserError('The sheet needs a supervisor’s signature first.');
  if (r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date > dayFromNow(1)) throw new UserError('The date on the sheet is in the future.');

  // The same sheet photographed again: same organization + date + hours.
  const fingerprint = hash(`${pid}|${clean(r.organization, 80).toLowerCase()}|${r.date || ''}|${written}`);
  const [again] = await store.run([['EXISTS', `sheetfp:${fingerprint}`]]);
  if (Number(again)) throw new UserError('This hours sheet was already used.');

  const hours = Math.max(0.5, Math.min(halfHours(written), range[1]));
  await store.run([
    ['SET', `sheet:${imageHash}`, '1'],
    ['SET', `sheetfp:${fingerprint}`, '1'],
    ...(listing ? [['HSET', `confirmed:${listing.id}`, pid, String(hours)]] : []),
  ]);
  await addHours(pid, { place, kind, hours, how: 'sheet', date: r.date || today, listingId: listing ? listing.id : '' });
  const capped = hours < halfHours(written);
  return {
    ...(await me(pid)),
    added: hours,
    note: capped ? `Your sheet says ${written} hours, but this place gives up to ${range[1]} hours per visit, so ${hours} were added.` : '',
  };
}

// ---------- sponsor posts ----------

const CATEGORIES = [...KINDS.map((k) => k.id), 'other'];
// Places that are never OK for a volunteer post (from the map's own labels).
const DANGEROUS_PLACES = {
  amenity: ['bar', 'pub', 'nightclub', 'casino', 'gambling', 'stripclub', 'brothel', 'swingerclub', 'love_hotel', 'smoking_area', 'hookah_lounge', 'prison', 'shelter_for_adults_only'],
  shop: ['alcohol', 'cannabis', 'tobacco', 'e-cigarette', 'erotic', 'weapons', 'pawnbroker', 'gun', 'firearms', 'adult'],
  leisure: ['adult_gaming_centre', 'hackerspace_adult'],
  landuse: ['military', 'industrial', 'quarry', 'landfill', 'construction', 'brownfield'],
  military: ['*'],
  man_made: ['wastewater_plant', 'works', 'mineshaft'],
  building: ['ruins', 'abandoned'],
  sport: ['shooting'],
};
const HOME_TYPES = ['house', 'residential', 'apartments', 'detached', 'semidetached_house', 'terrace', 'bungalow', 'dormitory', 'houseboat', 'static_caravan'];

function isDangerousPlace(hit) {
  const cls = hit.category || hit.class;
  const list = DANGEROUS_PLACES[cls];
  return Boolean(list && (list.includes('*') || list.includes(hit.type)));
}

async function geocode(address) {
  const params = new URLSearchParams({ q: address, format: 'jsonv2', limit: '1', addressdetails: '1', extratags: '1', namedetails: '1', countrycodes: 'us' });
  const list = await nearby.getJson(`${nearby.SEARCH_URL}?${params.toString()}`, 12000);
  return Array.isArray(list) && list[0] ? list[0] : null;
}

function readPost(b) {
  const p = {
    title: clean(b.title, 80),
    org: clean(b.org, 80),
    description: cleanLong(b.description, 1001),
    category: CATEGORIES.includes(b.category) ? b.category : '',
    address: clean(b.address, 150),
    ageMin: num(b.ageMin),
    ageMax: num(b.ageMax),
    hoursMin: num(b.hoursMin),
    hoursMax: num(b.hoursMax),
    date: String(b.date || ''),
    time: clean(b.time, 40),
    spots: num(b.spots),
    bring: clean(b.bring, 200),
    supervised: Boolean(b.supervised),
  };
  const earliest = dayFromNow(-1);
  const yearOut = dayFromNow(366);
  if (p.title.length < 4) throw new UserError('Please add a name for the opportunity (at least 4 letters).');
  if (p.org.length < 2) throw new UserError('Please add your organization’s name.');
  if (p.description.length < 20) throw new UserError('Please describe what volunteers will do (at least 20 letters).');
  if (p.description.length > 1000) throw new UserError('The description can be up to 1000 characters.');
  if (!p.category) throw new UserError('Please pick a category.');
  if (p.address.length < 5) throw new UserError('Please add the full address (street, city, state).');
  if (!Number.isInteger(p.ageMin) || !Number.isInteger(p.ageMax) || p.ageMin < 11 || p.ageMax > 99 || p.ageMin > p.ageMax)
    throw new UserError('Please set an age range between 11 and 99 (lowest age first).');
  if (!(p.hoursMin >= 0.5) || !(p.hoursMax <= 12) || p.hoursMin > p.hoursMax) throw new UserError('Please set the hours volunteers get: between 0.5 and 12, lowest first.');
  p.hoursMin = halfHours(p.hoursMin);
  p.hoursMax = halfHours(p.hoursMax);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date) || p.date < earliest || p.date > yearOut) throw new UserError('Please pick a date from today up to one year away.');
  if (p.time.length < 3) throw new UserError('Please add the time (for example 9:00 AM – 12:00 PM).');
  if (!Number.isInteger(p.spots) || p.spots < 1 || p.spots > 500) throw new UserError('Please set how many volunteers you need (1–500).');
  if (p.ageMin < 18 && !p.supervised) throw new UserError('Posts for volunteers under 18 must have an adult supervisor on site. Please check that box.');
  for (const text of [p.title, p.org, p.description, p.bring, p.time]) {
    const problem = postProblem(text);
    if (problem) throw new UserError(problem);
  }
  return p;
}

async function ban(pid, reason) {
  await store.run([['SET', `ban:${pid}`, clean(reason, 200) || 'Unsafe post', 'EX', BAN_SECONDS]]);
  await sendInbox(pid, { type: 'ban', icon: 'ban', title: 'Banned for 2 weeks', body: `${BAN_MESSAGE} Reason: ${clean(reason, 200)}` });
  return banInfo(pid);
}

async function createPost(pid, body) {
  const u = await getUser(pid);
  if (!u || u.role !== 'sponsor') throw new UserError('Only sponsors can post.');
  if (await overLimit(pid, 'ai', AI_CHECKS_PER_HOUR)) throw new UserError('Too many posts. Please wait an hour.');
  const p = readPost(body.post || {});

  // 1. The address must be a real place.
  let hit;
  try {
    hit = await geocode(p.address);
  } catch (e) {
    throw new UserError('Couldn’t check the address right now, so it wasn’t posted. Please try again in a minute.', { status: 'unavailable', log: e.message });
  }
  if (!hit) throw new UserError('We couldn’t find that address. Please check the street, city and state.', { status: 'bad_address' });
  const cls = hit.category || hit.class;
  if (cls === 'building' && HOME_TYPES.includes(hit.type)) {
    throw new UserError('That address looks like a home. Rally. only lists public places like libraries, parks, food banks and community centers.', { status: 'home_address' });
  }
  const a = hit.address || {};
  const town = a.city || a.town || a.village || a.hamlet || a.suburb || '';
  const state = (a['ISO3166-2-lvl4'] || '').replace(/^US-/, '') || a.state || '';

  // 2. Danger check: the map's label for the place, OpenAI's safety check, then the AI.
  const postText = `Title: ${p.title}\nOrganization: ${p.org}\nCategory: ${p.category}\nAges: ${p.ageMin}-${p.ageMax}\nHours: ${p.hoursMin}-${p.hoursMax}\nWhen: ${p.date} ${p.time}\nBring: ${p.bring}\nDescription: ${p.description}`;
  let danger = null;
  if (isDangerousPlace(hit)) danger = `The address is a ${hit.type.replace(/_/g, ' ')}, which isn’t a safe place for volunteers.`;
  if (!danger) {
    const mod = await aiSafe(() => moderate(postText));
    if (mod.flagged) danger = 'The post has unsafe content.';
  }
  let check = { dangerous: false, privateHome: false };
  if (!danger) {
    check = await aiSafe(() =>
      askJSON(
        'You are the safety checker for Rally., an app where kids (11-17) and adults find volunteer work. A sponsor wants to post an opportunity. Decide if the PLACE or the ACTIVITY is dangerous for the listed ages. Dangerous means: bars, clubs, casinos, adult stores, places selling alcohol/tobacco/vapes/weed/weapons, shooting ranges, construction or industrial sites, abandoned buildings, jails, anything with drugs, alcohol, weapons or violence, being alone with a stranger, getting into a stranger’s car, going to a private home, collecting personal info or money from volunteers, unpaid "jobs" that are really work for a business, or anything that seems like a scam or a trick to meet kids. Normal community volunteering (libraries, parks, food banks, shelters, schools, places of worship, nursing homes, hospitals, community centers, clean-ups, charity events) is NOT dangerous. Also say if the address seems to be a private home rather than a business/organization. Answer ONLY in JSON: {"dangerous": boolean, "privateHome": boolean, "reason": string (one short sentence)}.',
        `${postText}\nAddress the sponsor typed: ${p.address}\nWhat the map says is there: ${hit.display_name} (map label: ${cls}/${hit.type}${hit.name ? `, name: ${hit.name}` : ''})`
      )
    );
    if (check.dangerous) danger = clean(check.reason, 200) || 'The AI found this place or activity unsafe.';
  }
  if (danger) {
    const b = await ban(pid, danger);
    return { status: 'banned', message: BAN_MESSAGE, reason: danger, ban: b };
  }
  if (check.privateHome) {
    throw new UserError('That address looks like a home. Rally. only lists public places like libraries, parks, food banks and community centers.', { status: 'home_address' });
  }

  // 3. Safe: post it for everyone in the age range.
  const listing = {
    id: newId(),
    sponsor: pid,
    sponsorName: u.nickname,
    ...p,
    place: { lat: Number(hit.lat), lon: Number(hit.lon), name: hit.name || '', town, state },
    created: now(),
  };
  await store.run([
    ['SET', `listing:${listing.id}`, JSON.stringify(listing)],
    ['SADD', 'listings', listing.id],
    ['SADD', `posts:${pid}`, listing.id],
  ]);
  await sendInbox(pid, { type: 'post', icon: 'checkmark-circle', title: 'Your post is live', body: `“${p.title}” passed the safety check and can now be seen by volunteers aged ${p.ageMin}–${p.ageMax} nearby.` });
  return { status: 'ok', listing: listingForScreen(listing) };
}

async function getListing(id) {
  if (!/^[a-f0-9]{12}$/.test(id)) return null;
  const [t] = await store.run([['GET', `listing:${id}`]]);
  return t ? parse(t) : null;
}

// What volunteers see (the exact spot is shown, since it's a public place).
function listingForScreen(l, extra = {}) {
  const { sponsor, ...rest } = l;
  return { ...rest, sponsorPid: sponsor, ...extra };
}

function canSee(u, l) {
  if (!u) return false;
  if (u.role === 'student') {
    const [lo, hi] = AGE_GROUPS[u.ageGroup] || [11, 17];
    return l.ageMin <= Math.min(hi, 17) && l.ageMax >= lo;
  }
  if (u.role === 'adult') return l.ageMax >= 18;
  return false;
}

async function listingsNear(pid, body) {
  const u = await getUser(pid);
  if (!u) throw new UserError('Please finish setting up first.');
  const loc = nearby.cleanLocation(body.location);
  if (!loc) return { status: 'ok', listings: [] };
  const radius = Math.min(20, Math.max(3, Number(body.radius) || 10));
  let point;
  try {
    point = await nearby.findPoint(loc);
  } catch {
    return { status: 'unavailable', listings: [] };
  }
  if (!point) return { status: 'ok', listings: [] };
  const [ids] = await store.run([['SMEMBERS', 'listings']]);
  const all = (await Promise.all((ids || []).slice(0, 500).map(getListing))).filter(Boolean);
  const earliest = dayFromNow(-1);
  const shown = [];
  for (const l of all) {
    if (l.date < earliest || !canSee(u, l)) continue;
    const miles = nearby.milesBetween(point, l.place);
    if (miles > radius) continue;
    if (await banInfo(l.sponsor)) continue; // banned sponsors' posts are hidden
    const [taken, mine, reports] = await store.run([['SCARD', `signups:${l.id}`], ['SISMEMBER', `signups:${l.id}`, pid], ['SCARD', `lreports:${l.id}`]]);
    if (Number(reports) >= 2) continue;
    shown.push(listingForScreen(l, { miles: Math.round(miles * 10) / 10, taken: Number(taken), signedUp: Number(mine) === 1 }));
  }
  shown.sort((a, b) => a.date.localeCompare(b.date) || a.miles - b.miles);
  return { status: 'ok', listings: shown };
}

async function mySignups(pid) {
  const [ids] = await store.run([['SMEMBERS', `mysignups:${pid}`]]);
  const out = [];
  for (const id of ids || []) {
    const l = await getListing(id);
    if (!l) continue;
    const [hours, gave] = await store.run([['HGET', `confirmed:${id}`, pid], ['HGET', `srated:${id}`, pid]]);
    out.push(listingForScreen(l, { signedUp: true, confirmedHours: hours ? Number(hours) : null, iRated: gave ? Number(gave) : null }));
  }
  out.sort((a, b) => b.date.localeCompare(a.date));
  return { status: 'ok', listings: out };
}

async function signUp(pid, body) {
  const u = await getUser(pid);
  if (!u || u.role === 'sponsor') throw new UserError('Only volunteers can sign up.');
  const l = await getListing(String(body.id || ''));
  if (!l || (await banInfo(l.sponsor))) throw new UserError('That post isn’t available anymore.');
  if (!canSee(u, l)) throw new UserError('This one isn’t for your age group.');
  if (l.date < dayFromNow(-1)) throw new UserError('This one already happened.');
  const [taken, mine] = await store.run([['SCARD', `signups:${l.id}`], ['SISMEMBER', `signups:${l.id}`, pid]]);
  if (Number(mine)) return { status: 'ok' };
  if (Number(taken) >= l.spots) throw new UserError('Sorry, all spots are taken.');
  await store.run([['SADD', `signups:${l.id}`, pid], ['SADD', `mysignups:${pid}`, l.id]]);
  await sendInbox(pid, { type: 'signup', icon: 'calendar', title: `You’re signed up: ${l.title}`, body: `${l.date}, ${l.time}. ${l.place.name ? l.place.name + ', ' : ''}${l.address}. ${u.role === 'student' ? 'Go with a trusted adult or tell one where you’ll be. ' : ''}After you help, ask the sponsor to confirm your hours, or scan your signed hours sheet.` });
  await sendInbox(l.sponsor, { type: 'signup', icon: 'person-add', title: `New volunteer for ${l.title}`, body: `${u.nickname} signed up. See them in the Volunteers tab.` });
  return { status: 'ok' };
}

async function cancelSignUp(pid, body) {
  const id = String(body.id || '');
  const [done] = await store.run([['HGET', `confirmed:${id}`, pid]]);
  if (done) throw new UserError('Your hours for this one are already added.');
  await store.run([['SREM', `signups:${id}`, pid], ['SREM', `mysignups:${pid}`, id]]);
  return { status: 'ok' };
}

async function myPosts(pid) {
  const u = await getUser(pid);
  if (!u || u.role !== 'sponsor') throw new UserError('Only sponsors have posts.');
  const [ids] = await store.run([['SMEMBERS', `posts:${pid}`]]);
  const out = [];
  for (const id of ids || []) {
    const l = await getListing(id);
    if (!l) continue;
    const [people, confirmed, rated, gotRatings] = await store.run([
      ['SMEMBERS', `signups:${id}`],
      ['HGETALL', `confirmed:${id}`],
      ['HGETALL', `rated:${id}`],
      ['HGETALL', `srated:${id}`],
    ]);
    const conf = toObj(confirmed);
    const rate = toObj(rated);
    const profiles = await publicProfiles(people || []);
    const volunteers = (people || [])
      .filter((p) => profiles[p])
      .map((p) => ({ ...profiles[p], confirmedHours: conf[p] ? Number(conf[p]) : null, stars: rate[p] ? Number(rate[p]) : null }));
    const vr = Object.values(toObj(gotRatings)).map(Number);
    out.push(
      listingForScreen(l, {
        volunteers,
        taken: volunteers.length,
        volunteerRating: vr.length ? Math.round((vr.reduce((s, x) => s + x, 0) / vr.length) * 10) / 10 : 0,
      })
    );
  }
  out.sort((a, b) => b.created - a.created);
  return { status: 'ok', listings: out };
}

async function removePost(pid, body) {
  const id = String(body.id || '');
  const l = await getListing(id);
  if (!l || l.sponsor !== pid) throw new UserError('That isn’t your post.');
  const [people] = await store.run([['SMEMBERS', `signups:${id}`]]);
  await store.run([['DEL', `listing:${id}`], ['SREM', 'listings', id], ['SREM', `posts:${pid}`, id]]);
  for (const p of people || []) {
    await store.run([['SREM', `mysignups:${p}`, id]]);
    await sendInbox(p, { type: 'news', icon: 'close-circle', title: `Canceled: ${l.title}`, body: `The sponsor removed “${l.title}” on ${l.date}.` });
  }
  return { status: 'ok' };
}

async function ownedSignup(pid, body) {
  const l = await getListing(String(body.id || ''));
  if (!l || l.sponsor !== pid) throw new UserError('That isn’t your post.');
  const who = String(body.pid || '');
  const [signed] = await store.run([['SISMEMBER', `signups:${l.id}`, who]]);
  if (!Number(signed)) throw new UserError('That volunteer didn’t sign up for this post.');
  return { l, who };
}

async function confirmHours(pid, body) {
  const { l, who } = await ownedSignup(pid, body);
  if (l.date > dayFromNow(1)) throw new UserError('You can confirm hours on or after the day of the event.');
  const [done] = await store.run([['HGET', `confirmed:${l.id}`, who]]);
  if (done) throw new UserError('Hours for this volunteer are already added.');
  const hours = halfHours(num(body.hours));
  if (!(hours >= l.hoursMin && hours <= l.hoursMax)) throw new UserError(`Pick between ${l.hoursMin} and ${l.hoursMax} hours.`);
  await store.run([['HSET', `confirmed:${l.id}`, who, String(hours)]]);
  await addHours(who, { place: l.title, kind: l.category, hours, how: 'sponsor', date: l.date, listingId: l.id });
  return myPosts(pid);
}

// Sponsor rates a volunteer (1–5 stars) → goes to the volunteer's inbox.
async function rateVolunteer(pid, body) {
  const { l, who } = await ownedSignup(pid, body);
  const stars = num(body.stars);
  if (![1, 2, 3, 4, 5].includes(stars)) throw new UserError('Pick 1 to 5 stars.');
  const [done] = await store.run([['HGET', `rated:${l.id}`, who]]);
  if (done) throw new UserError('You already rated this volunteer for this post.');
  const u = await getUser(who);
  await store.run([
    ['HSET', `rated:${l.id}`, who, String(stars)],
    ['HINCRBY', `user:${who}`, 'ratingSum', stars],
    ['HINCRBY', `user:${who}`, 'ratingCount', 1],
    ...(stars > Number(u.bestRating || 0) ? [['HSET', `user:${who}`, 'bestRating', String(stars)]] : []),
  ]);
  await sendInbox(who, { type: 'rating', icon: 'star', stars, title: `You got ${stars} star${stars === 1 ? '' : 's'}!`, body: `${l.org} rated how you did at “${l.title}”.` });
  await celebrate(who, Number(u.hours10 || 0) / 10);
  return myPosts(pid);
}

// Volunteer rates the sponsor's event (1–5 stars) after their hours are added.
async function rateSponsor(pid, body) {
  const l = await getListing(String(body.id || ''));
  if (!l) throw new UserError('That post isn’t available anymore.');
  const [signed, hours, done] = await store.run([['SISMEMBER', `signups:${l.id}`, pid], ['HGET', `confirmed:${l.id}`, pid], ['HGET', `srated:${l.id}`, pid]]);
  if (!Number(signed) || !hours) throw new UserError('You can rate it after your hours are added.');
  if (done) throw new UserError('You already rated this one.');
  const stars = num(body.stars);
  if (![1, 2, 3, 4, 5].includes(stars)) throw new UserError('Pick 1 to 5 stars.');
  await store.run([
    ['HSET', `srated:${l.id}`, pid, String(stars)],
    ['HINCRBY', `user:${l.sponsor}`, 'ratingSum', stars],
    ['HINCRBY', `user:${l.sponsor}`, 'ratingCount', 1],
  ]);
  await sendInbox(l.sponsor, { type: 'rating', icon: 'star', stars, title: `A volunteer gave you ${stars} star${stars === 1 ? '' : 's'}`, body: `For “${l.title}”.` });
  return mySignups(pid);
}

async function reportListing(pid, body) {
  const l = await getListing(String(body.id || ''));
  if (!l) return { status: 'ok' };
  await store.run([['SADD', `lreports:${l.id}`, pid]]);
  return { status: 'ok' };
}

async function deleteAccount(pid) {
  const [posts, signups] = await store.run([['SMEMBERS', `posts:${pid}`], ['SMEMBERS', `mysignups:${pid}`]]);
  for (const id of posts || []) await removePost(pid, { id });
  for (const id of signups || []) await store.run([['SREM', `signups:${id}`, pid]]);
  // The ban (if any) stays until it ends.
  await store.run(
    ['user', 'avatar', 'inbox', 'inboxseen', 'hours', 'vplaces', 'vkinds', 'ach', 'posts', 'mysignups'].map((k) => ['DEL', `${k}:${pid}`])
  );
  return { status: 'ok', account: null };
}

// ---------- the one entry point ----------

const ACTIONS = {
  me: (pid) => me(pid),
  setup,
  profile: updateProfile,
  avatar: setAvatar,
  public: (pid, b) => publicProfiles(b.pids).then((profiles) => ({ status: 'ok', profiles })),
  inbox: (pid) => inbox(pid),
  'scan-sheet': scanSheet,
  listings: listingsNear,
  'my-signups': (pid) => mySignups(pid),
  signup: signUp,
  'cancel-signup': cancelSignUp,
  'rate-sponsor': rateSponsor,
  'report-listing': reportListing,
  post: createPost,
  'my-posts': (pid) => myPosts(pid),
  'remove-post': removePost,
  'confirm-hours': confirmHours,
  'rate-volunteer': rateVolunteer,
  delete: (pid) => deleteAccount(pid),
};
const READ_ONLY = ['me', 'public', 'inbox', 'listings', 'my-signups', 'my-posts'];
const ALLOWED_WHEN_BANNED = [...READ_ONLY, 'delete', 'profile', 'avatar'];

async function handle(body) {
  body = body || {};
  const fn = ACTIONS[body.action];
  if (!fn) return { status: 'error', message: 'Unknown request.' };
  if (!store.isSetUp()) return { status: 'not_set_up' };
  try {
    const pid = publicId(cleanDevice(body.device));
    if (!READ_ONLY.includes(body.action)) {
      const ban = await banInfo(pid);
      if (ban && !ALLOWED_WHEN_BANNED.includes(body.action)) return { status: 'banned', message: BAN_MESSAGE, ban };
      if (await overLimit(pid, 'w', WRITES_PER_HOUR)) return { status: 'error', message: 'Too many changes. Please wait a bit.' };
    }
    return await fn(pid, body);
  } catch (e) {
    if (e instanceof UserError) return { status: e.extra.status || 'error', message: e.message, log: e.extra.log };
    if (e instanceof store.NotSetUp) return { status: 'not_set_up' };
    if (e.name === 'KeygenError') return { status: 'unavailable', message: e.message, fix: e.fix };
    throw e;
  }
}

module.exports = { handle, publicId, BAN_MESSAGE };
