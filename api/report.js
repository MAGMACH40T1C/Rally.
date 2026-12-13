// Vercel function: the page that checks a printed hours report, at /r/<code> (see lib/pages.js).
const { reportPage } = require('../lib/pages');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).send('Use GET');
  try {
    const out = await reportPage(req.query.t);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(out.status).send(out.html);
  } catch (e) {
    console.log('Report page problem:', e.message);
    return res.status(500).send('Something went wrong. Please try again later.');
  }
};
