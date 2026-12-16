// community.js — shared star ratings and safety reports.
// SERVER ONLY. Used by the local helper and the Vercel function api/community.js.
// Safety rules:
//  • Ratings are 1–5 stars only (no comments, no names). Devices are only known
//    by a random code made on the device (not a name, email or phone number).
//  • The average only counts people who rated. One rating per person per place.
//  • A place reported by 2 different devices is hidden for everyone.
//    (It's hidden right away for the person who reported it.)
//  • Each device can post a limited number of things per hour.
//  • Tags: after rating, a person can pick up to 5 words from a fixed list
//    (lib/tags.js) — no typing. Everyone sees what share of people picked each.

const store = require('./store');
const { noteProblem } = require('./moderate');
const { PLACE_TAGS, MAX_TAGS } = require('./tags');
const TAG_IDS = PLACE_TAGS.map((t) => t.id);

const HIDE_PLACE_AFTER = 2;
const WRITES_PER_HOUR = 15;
const REASONS = ['unsafe', 'not-real', 'personal-info', 'wrong-info', 'other'];

class UserError extends Error {}

const cleanKey = (k) => String(k || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 200);
function cleanDevice(d) {
  const v = String(d || '');
  if (!/^[a-z0-9-]{8,40}$/.test(v)) throw new UserError('bad device code');
  return v;
}

async function overLimit(device) {
  const bucket = Math.floor(Date.now() / 3600000);
  const k = `rl:${device}:${bucket}`;
  const [n] = await store.run([['INCR', k], ['EXPIRE', k, 3600]]);
  return n > WRITES_PER_HOUR;
}

function hashToObject(arr) {
  const o = {};
  for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = arr[i + 1];
  return o;
}

// Ratings and "hidden" flags for many places at once.
async function summaries(keys, device) {
  const list = [...new Set((keys || []).map(cleanKey).filter(Boolean))].slice(0, 80);
  if (!list.length) return {};
  const dev = device ? cleanDevice(device) : '-';
  const N = 6;
  const cmds = list.flatMap((k) => [
    ['HGETALL', `rating:${k}`],
    ['SCARD', `reports:${k}`],
    ['SISMEMBER', `reports:${k}`, dev],
    ['HGETALL', `tagcount:${k}`],
    ['SCARD', `taggers:${k}`],
    ['HGET', `ptags:${k}`, dev],
  ]);
  const out = await store.run(cmds);
  const result = {};
  list.forEach((k, i) => {
    const h = hashToObject(out[i * N]);
    const count = Number(h.count || 0);
    result[k] = {
      rating: count ? Math.round((Number(h.sum) / count) * 10) / 10 : 0,
      count,
      hidden: Number(out[i * N + 1]) >= HIDE_PLACE_AFTER,
      reportedByMe: Number(out[i * N + 2]) === 1,
      ...tagSummary(hashToObject(out[i * N + 3]), Number(out[i * N + 4]), out[i * N + 5]),
    };
  });
  return result;
}

// { tags: [{ id, count, percent }] most picked first, taggers, myTags }
function tagSummary(counts, taggers, mine) {
  const tags = TAG_IDS.map((id) => ({ id, count: Number(counts[id] || 0) }))
    .filter((t) => t.count > 0)
    .map((t) => ({ ...t, percent: taggers ? Math.round((t.count / taggers) * 100) : 0 }))
    .sort((a, b) => b.count - a.count || TAG_IDS.indexOf(a.id) - TAG_IDS.indexOf(b.id));
  let myTags = [];
  try {
    myTags = mine ? JSON.parse(mine) : [];
  } catch {
    myTags = [];
  }
  return { tags, taggers, myTags };
}

// Saves one person's tags for a place (replacing their old ones). Only for
// people who already rated it. Picking none removes their tags.
async function setTags({ key, tags, device }) {
  const k = cleanKey(key);
  const dev = cleanDevice(device);
  if (!k) throw new UserError('Missing place.');
  const picked = [...new Set(Array.isArray(tags) ? tags.map(String) : [])];
  if (picked.some((t) => !TAG_IDS.includes(t))) throw new UserError('Unknown tag.');
  if (picked.length > MAX_TAGS) throw new UserError(`Pick up to ${MAX_TAGS} tags.`);
  const [rated, old] = await store.run([['SISMEMBER', `raters:${k}`, dev], ['HGET', `ptags:${k}`, dev]]);
  if (Number(rated) !== 1) throw new UserError('Rate this place with stars first, then you can add tags.');
  if (await overLimit(dev)) throw new UserError('That’s a lot of changes! Please wait an hour.');
  let before = [];
  try {
    before = old ? JSON.parse(old) : [];
  } catch {
    before = [];
  }
  const cmds = [];
  for (const t of before) if (!picked.includes(t)) cmds.push(['HINCRBY', `tagcount:${k}`, t, -1]);
  for (const t of picked) if (!before.includes(t)) cmds.push(['HINCRBY', `tagcount:${k}`, t, 1]);
  if (picked.length) cmds.push(['HSET', `ptags:${k}`, dev, JSON.stringify(picked)], ['SADD', `taggers:${k}`, dev]);
  else cmds.push(['HSET', `ptags:${k}`, dev, '[]'], ['SREM', `taggers:${k}`, dev]);
  await store.run(cmds);
  const summary = (await summaries([k], dev))[k];
  return { ok: true, summary };
}

// Saves one person's star rating (1–5) for a place.
async function addRating({ key, rating, device }) {
  const k = cleanKey(key);
  const dev = cleanDevice(device);
  const stars = Number(rating);
  if (!k) throw new UserError('Missing place.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new UserError('Pick 1 to 5 stars.');
  const [already] = await store.run([['SISMEMBER', `raters:${k}`, dev]]);
  if (Number(already) === 1) return { ok: true, already: true };
  if (await overLimit(dev)) throw new UserError('That’s a lot of ratings! Please wait an hour.');
  await store.run([
    ['HINCRBY', `rating:${k}`, 'sum', stars],
    ['HINCRBY', `rating:${k}`, 'count', 1],
    ['SADD', `raters:${k}`, dev],
  ]);
  return { ok: true };
}

async function reportPlace({ key, reason, note, name, device }) {
  const k = cleanKey(key);
  const dev = cleanDevice(device);
  if (!k) throw new UserError('Missing place.');
  if (!REASONS.includes(reason)) throw new UserError('Pick a reason.');
  const n = String(note || '').replace(/\s+/g, ' ').trim().slice(0, 150);
  const problem = n ? noteProblem(n) : null;
  if (problem) throw new UserError(problem);
  if (await overLimit(dev)) throw new UserError('That’s a lot of reports! Please wait an hour.');
  await store.run([
    ['SADD', `reports:${k}`, dev],
    ['LPUSH', 'reportlog', JSON.stringify({ place: String(name || k).slice(0, 100), key: k, reason, note: n, at: new Date().toISOString() })],
    ['LTRIM', 'reportlog', 0, 499],
  ]);
  return { ok: true };
}

// One entry point: { action, ... } -> answer.
async function handle(body) {
  if (!store.isSetUp()) return { status: 'not_set_up' };
  const b = body || {};
  try {
    switch (b.action) {
      case 'summaries':
        return { status: 'ok', summaries: await summaries(b.keys, b.device) };
      case 'rate':
        return { status: 'ok', ...(await addRating(b)) };
      case 'report':
        return { status: 'ok', ...(await reportPlace(b)) };
      case 'tags':
        return { status: 'ok', ...(await setTags(b)) };
      default:
        return { status: 'error', message: 'Unknown action.' };
    }
  } catch (e) {
    if (e instanceof UserError) return { status: 'error', message: e.message };
    if (e instanceof store.NotSetUp) return { status: 'not_set_up' };
    if (e.name === 'KeygenError') return { status: 'error', message: e.message, fix: e.fix };
    throw e;
  }
}

module.exports = { handle, REASONS };
