// Vercel function: Rally. accounts, hours, inbox and sponsor posts (see lib/accounts.js).
// Needs the database connected in Vercel (Storage → Upstash → Redis → Connect)
// and KEYGEN_URL + KEYGEN_TOKEN for the AI safety checks.

const { handle } = require('../lib/accounts');

const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  recent.set(ip, list);
  return list.length > 60;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return res.status(429).json({ status: 'error', message: 'Too many requests. Wait a minute.' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const answer = await handle(body, { origin: process.env.PUBLIC_URL || `https://${host}` });
    if (answer.fix) console.log('Key service problem:', answer.message, '| fix:', answer.fix);
    if (answer.log) console.log('Account problem:', answer.log);
    const { fix, log, ...forScreen } = answer;
    return res.status(200).json(forScreen);
  } catch (e) {
    console.log('Account problem:', e.message);
    return res.status(502).json({ status: 'unavailable' });
  }
};
