// Vercel function: shared reviews and safety reports (see lib/community.js).
// Needs a database connected in Vercel: Storage → Upstash → Redis → Connect.

const { handle } = require('../lib/community');

const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  recent.set(ip, list);
  return list.length > 40;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return res.status(429).json({ status: 'error', message: 'Too many requests. Wait a minute.' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const answer = await handle(body);
    if (answer.fix) console.log('Key service problem:', answer.message, '| fix:', answer.fix);
    const { fix, ...forScreen } = answer;
    return res.status(200).json(forScreen);
  } catch (e) {
    console.log('Community problem:', e.message);
    return res.status(502).json({ status: 'unavailable' });
  }
};
