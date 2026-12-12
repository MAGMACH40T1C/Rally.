// Makes public/privacy.html, public/terms.html and public/support.html from
// src/data/legal.js. Run:  npm run legal
// The website (Vercel) serves them at /privacy, /terms and /support — use these
// links in the App Store and Google Play listings.
const fs = require('fs');
const path = require('path');
const { PRIVACY, TERMS, SUPPORT, SUPPORT_EMAIL } = require('../src/data/legal');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const linkEmail = (s) => esc(s).split(SUPPORT_EMAIL).join(`<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>`);

function html(doc) {
  const sections = doc.sections.map((sec) => `<h2>${esc(sec.h)}</h2><ul>${sec.items.map((i) => `<li>${linkEmail(i)}</li>`).join('')}</ul>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(doc.title)} · Rally.</title>
<style>body{margin:0;font-family:-apple-system,Segoe UI,Arial,sans-serif;background:#FBF7F3;color:#1F1915;line-height:1.55}
header{background:linear-gradient(135deg,#E0362B,#F07A2A,#F8B62D);color:#fff;padding:28px 20px}
header a{color:#fff;text-decoration:none;font-size:28px;font-weight:900}header p{margin:6px 0 0;opacity:.95}
main{max-width:760px;margin:0 auto;padding:10px 20px 40px}h1{font-size:30px;margin:24px 0 4px}h2{font-size:19px;margin:26px 0 6px}
.updated{color:#6B6058;margin:0 0 14px}li{margin:6px 0}a{color:#B53A1C}nav{margin-top:30px;padding-top:14px;border-top:1px solid #F0E6DD}nav a{margin-right:16px}</style>
</head><body><header><a href="/">Rally.</a><p>Track your hours. Build your profile. Share your impact.</p></header>
<main><h1>${esc(doc.title)}</h1><p class="updated">Last updated: ${esc(doc.updated)}</p><p>${linkEmail(doc.intro)}</p>
${sections}
<nav><a href="/privacy">Privacy policy</a><a href="/terms">Terms of use</a><a href="/support">Help &amp; support</a><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></nav></main></body></html>
`;
}

const out = path.join(__dirname, '..', 'public');
fs.mkdirSync(out, { recursive: true });
for (const [file, doc] of [['privacy.html', PRIVACY], ['terms.html', TERMS], ['support.html', SUPPORT]]) {
  fs.writeFileSync(path.join(out, file), html(doc));
  console.log('Made public/' + file);
}
