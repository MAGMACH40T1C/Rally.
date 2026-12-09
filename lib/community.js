// community.js — shared reviews (ratings + comments) and safety reports.
// SERVER ONLY. Used by the local helper and the Vercel function api/community.js.
// Safety rules:
//  • No names: reviews show as "A Rally. volunteer". Devices are only known by
//    a random code made on the device (not a name, email or phone number).
//  • Every comment is checked by lib/moderate.js before it's saved.
//  • A comment that anyone reports is hidden for everyone right away.
//  • A place reported by 2 different devices is hidden for everyone.
//    (It's hidden right away for the person who reported it.)
//  • Each device can post a limited number of things per hour.

const crypto = require('crypto');
const store = require('./store');
const { checkComment, noteProblem } = require('./moderate');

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
  const cmds = list.flatMap((k) => [['HGETALL', `rating:${k}`], ['SCARD', `reports:${k}`], ['SISMEMBER', `reports:${k}`, dev]]);
  const out = await store.run(cmds);
  const result = {};
  list.forEach((k, i) => {
    const h = hashToObject(out[i * 3]);
    const count = Number(h.count || 0);
    result[k] = {
      rating: count ? Math.round((Number(h.sum) / count) * 10) / 10 : 0,
      count,
      hidden: Number(out[i * 3 + 1]) >= HIDE_PLACE_AFTER,
      reportedByMe: Number(out[i * 3 + 2]) === 1,
    };
  });
  return result;
}

// Visible reviews for one place (newest first).
async function reviews(key) {
  const k = cleanKey(key);
  const [raw] = await store.run([['LRANGE', `reviews:${k}`, 0, 49]]);
  const items = (raw || []).map((r) => {
    try {
      return JSON.parse(r);
    } catch {
      return null;
    }
  }).filter(Boolean);
  if (!items.length) return [];
  const flags = await store.run(items.map((r) => ['SCARD', `reviewflags:${r.id}`]));
  return items
    .filter((_, i) => Number(flags[i]) === 0)
    .map((r) => ({ id: r.id, rating: r.rating, text: r.text, at: r.at, by: 'A Rally. volunteer' }));
}

async function addReview({ key, rating, text, device }) {
  const k = cleanKey(key);
  const dev = cleanDevice(device);
  const stars = Number(rating);
  if (!k) throw new UserError('Missing place.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw new UserError('Pick 1 to 5 stars.');
  const [already] = await store.run([['SISMEMBER', `reviewers:${k}`, dev]]);
  if (Number(already) === 1) throw new UserError('You already reviewed this place.');
  if (await overLimit(dev)) throw new UserError('That’s a lot of posts! Please wait an hour.');

  const comment = String(text || '').replace(/\s+/g, ' ').trim();
  const check = await checkComment(comment); // throws if the safety check can't run
  if (!check.ok) throw new UserError(check.problem);

  const review = { id: crypto.randomUUID(), rating: stars, text: comment, at: new Date().toISOString() };
  await store.run([
    ['LPUSH', `reviews:${k}`, JSON.stringify(review)],
    ['LTRIM', `reviews:${k}`, 0, 199],
    ['HINCRBY', `rating:${k}`, 'sum', stars],
    ['HINCRBY', `rating:${k}`, 'count', 1],
    ['SADD', `reviewers:${k}`, dev],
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

async function reportReview({ reviewId, device }) {
  const dev = cleanDevice(device);
  const id = String(reviewId || '');
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new UserError('Missing review.');
  if (await overLimit(dev)) throw new UserError('That’s a lot of reports! Please wait an hour.');
  await store.run([
    ['SADD', `reviewflags:${id}`, dev],
    ['LPUSH', 'reportlog', JSON.stringify({ review: id, reason: 'review', at: new Date().toISOString() })],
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
      case 'reviews':
        return { status: 'ok', reviews: await reviews(b.key) };
      case 'review':
        return { status: 'ok', ...(await addReview(b)) };
      case 'report':
        return { status: 'ok', ...(await reportPlace(b)) };
      case 'report-review':
        return { status: 'ok', ...(await reportReview(b)) };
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
