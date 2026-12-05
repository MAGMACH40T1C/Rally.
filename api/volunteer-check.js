// Vercel function: checks places' own websites for a real volunteer page.
// Used by the app when it had to search for places from the device.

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
  if (tooMany(ip)) return res.status(429).json({ error: 'busy' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const websites = Array.isArray(body && body.websites) ? body.websites : [];
    return res.status(200).json({ checks: await checkVolunteerPages(websites) });
  } catch (e) {
    console.log('Volunteer check problem:', e.message);
    return res.status(502).json({ error: 'check_failed' });
  }
};
