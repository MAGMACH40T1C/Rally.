// pages.js — small web pages opened from Rally.'s emails. SERVER ONLY.
//  • /api/consent?t=…  a parent approves (or doesn't) their under-13 child's account
//  • /api/admin?t=…    Rally.'s support team reviews a sponsor (from the support email)
// The long random code in the link is the only key, so each link only works for
// the one person or sponsor it was made for. Buttons send a POST, so email apps
// that "preview" links can't press them by accident.

const accounts = require('./accounts');
const { escapeHtml: e, SUPPORT_EMAIL } = require('./email');

function page(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(title)} · Rally.</title>
<style>body{margin:0;font-family:-apple-system,Segoe UI,Arial,sans-serif;background:#FBF7F3;color:#1F1915}
.top{background:linear-gradient(135deg,#E0362B,#F07A2A,#F8B62D);color:#fff;padding:22px;font-size:26px;font-weight:900}
.box{max-width:560px;margin:24px auto;background:#fff;border:1px solid #F0E6DD;border-radius:16px;padding:22px}
h1{font-size:22px;margin:0 0 12px}p,li{line-height:1.5}button{font-size:16px;font-weight:700;border:0;border-radius:999px;padding:13px 22px;margin:6px 6px 6px 0;cursor:pointer}
.go{background:#E14D2A;color:#fff}.no{background:#F0E6DD;color:#1F1915}.warn{background:#A3123A;color:#fff}.small{color:#6B6058;font-size:13px}
.note{background:#FDEDE7;border-radius:12px;padding:12px}</style></head>
<body><div class="top">Rally.</div><div class="box">${body}<p class="small">Questions? Email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> · <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms</a></p></div></body></html>`;
}

const form = (t, buttons) =>
  `<form method="post"><input type="hidden" name="t" value="${e(t)}">${buttons.map(([value, label, cls]) => `<button class="${cls}" name="choice" value="${value}">${e(label)}</button>`).join('')}</form>`;

const gone = () => page('Link not working', '<h1>This link doesn’t work anymore</h1><p>It may have run out, or it was already used.</p>');

// method: 'GET' or 'POST'. params: { t, choice }. Returns { status, html }.
async function consentPage(method, params) {
  const t = String(params.t || '');
  if (method === 'POST') {
    const choice = params.choice;
    if (!['allow', 'deny'].includes(choice)) return { status: 400, html: gone() };
    const r = await accounts.consentDecide(t, choice === 'allow');
    if (!r) return { status: 404, html: gone() };
    return {
      status: 200,
      html: r.allowed
        ? page('Approved', `<h1>Thank you!</h1><p>${e(r.nickname)}’s Rally. account is approved. They can now add a picture, write a bio, log volunteer hours and sign up for events.</p><p>Your email can also be used to sign in to this account on a new device. To delete the account any time, use Settings → Delete my account in the app, or email us.</p>`)
        : page('Not approved', `<h1>Account deleted</h1><p>You didn’t approve, so ${e(r.nickname)}’s Rally. account and everything in it was deleted.</p>`),
    };
  }
  const rec = await accounts.consentRecord(t);
  if (!rec) return { status: 404, html: gone() };
  return {
    status: 200,
    html: page(
      'Parent permission',
      `<h1>Can ${e(rec.user.nickname)} use Rally.?</h1>
<p>Your child signed up for <b>Rally.</b>, an app that helps students find safe volunteer places, track their volunteer hours and earn badges. They said they are <b>11–12 years old</b>.</p>
<p>Because they are under 13, a US law (COPPA) says we need a parent’s or guardian’s permission before they can:</p>
<ul><li>upload a profile picture (it’s checked, and it must not show a real person)</li><li>write a short bio (checked for personal info and unkind words)</li><li>scan volunteer hours sheets (the picture is checked and then thrown away)</li><li>sign up for volunteer events posted by verified organizations</li></ul>
<div class="note"><p><b>What Rally. never does:</b> ask for your child’s real name, home address, school or phone number; show their ZIP code, city or age to anyone; let users send each other messages; or sell any information.</p></div>
<p>Read the full <a href="/privacy">privacy policy</a> and <a href="/terms">terms</a>.</p>
${form(t, [
  ['allow', 'I’m the parent or guardian, and I approve', 'go'],
  ['deny', 'Don’t approve (delete the account)', 'no'],
])}`
    ),
  };
}

async function adminPage(method, params) {
  const t = String(params.t || '');
  if (method === 'POST') {
    const r = await accounts.reviewDecide(t, String(params.choice || ''));
    if (!r) return { status: 404, html: gone() };
    const said = { approve: 'approved', deny: 'not approved', ban: 'banned for 2 weeks', unverify: 'unverified (posts hidden)', clear: 'cleared (posts shown again)' }[r.decision];
    return { status: 200, html: page('Done', `<h1>Done</h1><p>${e(r.nickname)} was ${said}. The sponsor gets a message in their Rally. inbox.</p>`) };
  }
  const rec = await accounts.reviewRecord(t);
  if (!rec) return { status: 404, html: gone() };
  if (rec.type === 'sponsor') {
    return {
      status: 200,
      html: page(
        'Sponsor review',
        `<h1>Check this organization</h1>
<p><b>Team nickname:</b> ${e(rec.user.nickname)}<br><b>Organization:</b> ${e(rec.orgName)}<br><b>Website:</b> ${e(rec.website)}<br><b>Public contact:</b> ${e(rec.contact)}</p>
<p><b>About:</b> ${e(rec.about)}</p>
<div class="note"><p>Before approving: open the website, check it’s a real organization (a school, library, city program, registered nonprofit…), and if you can, call or email the public contact to confirm the person works there.</p></div>
${form(t, [
  ['approve', 'Approve: it’s a real organization', 'go'],
  ['deny', 'Deny', 'no'],
])}`
      ),
    };
  }
  const list = rec.history
    .map((h) => `<li>${e(new Date(h.at).toLocaleDateString())}: <b>${e(rec.reasons[h.reason] || h.reason)}</b> — “${e(h.title)}”${h.note ? `<br><span class="small">${e(h.note)}</span>` : ''}</li>`)
    .join('');
  return {
    status: 200,
    html: page(
      'Sponsor report',
      `<h1>Reports about ${e(rec.user.nickname)}</h1>
<p><b>Organization:</b> ${e(rec.user.orgName || '(not verified)')} ${rec.user.orgDomain ? `(${e(rec.user.orgDomain)})` : ''}<br><b>Verified:</b> ${rec.user.orgVerified === '1' ? 'yes' : 'no'}<br><b>People who reported:</b> ${rec.reports}<br><b>Posts hidden right now:</b> ${rec.hold ? 'yes' : 'no'}</p>
<ul>${list || '<li>No details.</li>'}</ul>
${form(t, [
  ['ban', 'Ban for 2 weeks', 'warn'],
  ['unverify', 'Remove verification (hide posts)', 'no'],
  ['clear', 'It’s fine: clear the reports', 'go'],
])}`
    ),
  };
}

module.exports = { consentPage, adminPage };
