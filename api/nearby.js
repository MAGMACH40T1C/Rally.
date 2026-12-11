// Vercel function: finds real places near the student's ZIP or city.
// Uses free map data (Zippopotam.us + OpenStreetMap). The AI is not involved.

const { findNearby } = require('../lib/nearby');
const { checkVolunteerPages } = require('../lib/volunteer');

const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  recent.set(ip, list);
  return list.length > 6;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return res.status(429).json({ status: 'busy' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    return res.status(200).json(await findNearby(body && body.location, { check: checkVolunteerPages, radius: body && body.radius }));
  } catch (e) {
    console.log('Nearby search problem:', e.message);
    return res.status(502).json({ status: 'unavailable', reason: String(e.message).slice(0, 300) });
  }
};
