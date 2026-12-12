// Vercel function: the page opened from Rally.'s sponsor review emails (sent to support). See lib/pages.js.
const { adminPage } = require('../lib/pages');

module.exports = async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).send('Use GET or POST');
  try {
    const body = typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body || {};
    const out = await adminPage(req.method, { ...req.query, ...(req.method === 'POST' ? body : {}) });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(out.status).send(out.html);
  } catch (e) {
    console.log('Page problem:', e.message);
    return res.status(500).send('Something went wrong. Please try again later.');
  }
};
