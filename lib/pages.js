// pages.js — small web pages opened from Rally's emails. SERVER ONLY.
//  • /api/consent?t=…  a parent approves (or doesn't) their under-13 child's account
//  • /api/admin?t=…    Rally's support team reviews a sponsor (from the support email)
// The long random code in the link is the only key, so each link only works for
// the one person or sponsor it was made for. Buttons send a POST, so email apps
// that "preview" links can't press them by accident.

const accounts = require('./accounts');
const { escapeHtml: e, SUPPORT_EMAIL } = require('./email');

function page(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(title)}${/Rally$/.test(title) ? '' : ' · Rally'}</title>
<style>body{margin:0;font-family:-apple-system,Segoe UI,Arial,sans-serif;background:#FBF7F3;color:#1F1915}
.top{background:linear-gradient(135deg,#E0362B,#F07A2A,#F8B62D);color:#fff;padding:22px;font-size:26px;font-weight:900}
.box{max-width:560px;margin:24px auto;background:#fff;border:1px solid #F0E6DD;border-radius:16px;padding:22px}
h1{font-size:22px;margin:0 0 12px}p,li{line-height:1.5}button{font-size:16px;font-weight:700;border:0;border-radius:999px;padding:13px 22px;margin:6px 6px 6px 0;cursor:pointer}
.go{background:#E14D2A;color:#fff}.no{background:#F0E6DD;color:#1F1915}.warn{background:#A3123A;color:#fff}.small{color:#6B6058;font-size:13px}
.note{background:#FDEDE7;border-radius:12px;padding:12px}</style></head>
<body><div class="top">Rally</div><div class="box">${body}<p class="small">Questions? Email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> · <a href="/privacy">Privacy policy</a> · <a href="/terms">Terms</a></p></div></body></html>`;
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
        ? page('Approved', `<h1>Thank you!</h1><p>${e(r.nickname)}’s Rally account is approved. They can now add a picture, write a bio, log volunteer hours and sign up for events.</p><p>Your email can also be used to sign in to this account on a new device. To delete the account any time, use Settings → Delete my account in the app, or email us.</p>`)
        : page('Not approved', `<h1>Account deleted</h1><p>You didn’t approve, so ${e(r.nickname)}’s Rally account and everything in it was deleted.</p>`),
    };
  }
  const rec = await accounts.consentRecord(t);
  if (!rec) return { status: 404, html: gone() };
  return {
    status: 200,
    html: page(
      'Parent permission',
      `<h1>Can ${e(rec.user.nickname)} use Rally?</h1>
<p>Your child signed up for <b>Rally</b>, an app that helps students find safe volunteer places, track their volunteer hours and earn badges. They said they are <b>11–12 years old</b>.</p>
<p>Because they are under 13, a US law (COPPA) says we need a parent’s or guardian’s permission before they can:</p>
<ul><li>upload a profile picture (it’s checked, and it must not show a real person)</li><li>write a short bio (checked for personal info and unkind words)</li><li>scan volunteer hours sheets (the picture is checked and then thrown away)</li><li>sign up for volunteer events posted by verified organizations</li></ul>
<div class="note"><p><b>What Rally never does:</b> ask for your child’s real name, home address, school or phone number; show their ZIP code, city or age to anyone; let users send each other messages; or sell any information.</p></div>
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
    return { status: 200, html: page('Done', `<h1>Done</h1><p>${e(r.nickname)} was ${said}. The sponsor gets a message in their Rally inbox.</p>`) };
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

// ---------- a shared public profile: /p/<code> ----------
const { LEVEL_FRAMES, SPECIAL_FRAMES } = require('./progress');
const PRESET_COLORS = {
  paw: ['#F8B62D', '#F07A2A'], leaf: ['#7BD389', '#2E7D4F'], book: ['#7FB2FF', '#1F5FD1'], music: ['#D49BFF', '#6D3FD1'],
  basketball: ['#FFB27A', '#E14D2A'], rocket: ['#9FE7FF', '#0E6B68'], heart: ['#FF9AA8', '#D7263D'], planet: ['#B3A6FF', '#3A2C8F'],
  flower: ['#FFC6E0', '#C2417A'], game: ['#A0E9C5', '#177245'], sunny: ['#FFE08A', '#F5A90A'], fish: ['#8FD8FF', '#1A73B8'],
};

async function profilePage(token) {
  const p = await accounts.sharedProfile(token);
  if (!p) return { status: 404, html: page('Profile not found', '<h1>This profile link doesn’t work</h1><p>It may have been turned off.</p><p><a href="/">Open Rally</a></p>') };
  const frame = p.frame && p.frame !== 'level' ? SPECIAL_FRAMES[p.frame] : LEVEL_FRAMES[p.level || 1];
  const ring = frame && frame.ring ? `linear-gradient(135deg, ${frame.ring.join(', ')})` : '#F0E6DD';
  let pic;
  if (p.avatar && p.avatar.startsWith('data:image/')) pic = `<img src="${e(p.avatar)}" alt="" style="width:120px;height:120px;border-radius:50%;object-fit:cover;display:block">`;
  else {
    const colors = PRESET_COLORS[(p.avatar || '').replace('preset:', '')] || ['#F07A2A', '#E0362B'];
    pic = `<div style="width:120px;height:120px;border-radius:50%;background:linear-gradient(135deg,${colors[0]},${colors[1]});color:#fff;font-size:52px;font-weight:900;display:flex;align-items:center;justify-content:center">${e((p.nickname || '?').slice(0, 1).toUpperCase())}</div>`;
  }
  const badges = (p.badges || []).map((b) => `<span style="display:inline-block;background:#FDEDE7;color:#B53A1C;border-radius:999px;padding:5px 11px;margin:3px;font-size:13px;font-weight:700">${e(b.name)}</span>`).join('');
  const rating = p.rating && p.rating.count ? `<p style="font-size:18px;margin:6px 0">${'★'.repeat(Math.round(p.rating.rating))}${'☆'.repeat(5 - Math.round(p.rating.rating))} <b>${p.rating.rating}</b> <span class="small">(${p.rating.count} ratings)</span></p>` : '';
  const title = p.level ? `${p.nickname} · Level ${p.level} on Rally` : `${p.nickname} on Rally`;
  const body = `<div style="text-align:center">
<div style="display:inline-block;padding:7px;border-radius:50%;background:${ring}"><div style="background:#fff;border-radius:50%;padding:4px">${pic}</div></div>
<h1 style="margin:14px 0 4px;font-size:28px">${e(p.nickname)}</h1>
${p.level ? `<p style="margin:0"><span style="background:#1F1915;color:#fff;border-radius:999px;padding:4px 12px;font-weight:800">Level ${p.level}</span> <span class="small">${e(frame ? frame.name : '')} frame</span></p>` : '<p style="margin:0"><b>Volunteer organization</b></p>'}
${p.tag ? `<p style="margin:10px 0"><span style="background:linear-gradient(135deg,#A87408,#E9B23C,#FFE08A);color:#4A2F00;border-radius:999px;padding:6px 14px;font-weight:900">${e(p.tag)}</span></p>` : ''}
${p.verifiedOrg ? `<p>✔ Verified organization · ${e(p.verifiedOrg)}</p>` : ''}
${rating}
${p.bio ? `<p style="text-align:left;background:#FBF7F3;border-radius:12px;padding:12px">${e(p.bio)}</p>` : ''}
${badges ? `<div style="margin:10px 0">${badges}</div>` : ''}
<p style="margin-top:22px"><a href="/" style="background:#E14D2A;color:#fff;padding:13px 24px;border-radius:999px;text-decoration:none;font-weight:800">Find places to volunteer on Rally</a></p>
<p class="small">Track your hours. Build your profile. Share your impact.</p></div>`;
  const html = page(title, body).replace('<meta name="robots" content="noindex">', `<meta name="robots" content="noindex"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="Track your hours. Build your profile. Share your impact.">`);
  return { status: 200, html };
}

// ---------- checking a printed hours report: /r/<code> ----------
const KIND_NAMES = Object.fromEntries(require('../src/data/places.json').map((k) => [k.id, k.short]));
async function reportPage(code) {
  const r = await accounts.savedReport(code);
  if (!r) return { status: 404, html: page('Report not found', '<h1>This report code doesn’t work</h1><p>Check the code on the printed report. Reports can be checked for about a year after they’re made.</p>') };
  const made = new Date(r.created).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const rows = r.entries
    .map((x) => `<tr><td>${e(x.date)}</td><td>${e(x.place)}<br><span class="small">${e(KIND_NAMES[x.kind] || 'Other')}</span></td><td style="text-align:right"><b>${e(x.hours)}</b></td><td class="small">${x.how === 'sponsor' ? `Confirmed by ${e(x.org || 'the organization')}${x.orgDomain ? ` (verified: ${e(x.orgDomain)})` : ''}` : `Signed hours sheet${x.org ? ` from ${e(x.org)}` : ''}, checked by Rally`}</td></tr>`)
    .join('');
  const body = `<h1>Volunteer hours report</h1>
<p><b>Rally nickname:</b> ${e(r.nickname)}<br><b>Report made:</b> ${e(made)}<br><b>Covers:</b> ${r.from ? `${e(r.from)} to ${e(new Date(r.created).toISOString().slice(0, 10))}` : 'all hours'}<br><b>Report code:</b> ${e(r.code)}</p>
<p style="font-size:22px;margin:10px 0"><b>${e(r.total)} hours</b> <span class="small">· ${r.entries.length} entries · ${r.confirmed} confirmed by organizations</span></p>
<table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="text-align:left;border-bottom:2px solid #F0E6DD"><th>Date</th><th>Place</th><th style="text-align:right">Hours</th><th>How it was checked</th></tr>${rows}</table>
<div class="note" style="margin-top:14px"><p>This is Rally’s saved copy of the report. If the hours on a printed copy match this page, the report wasn’t changed. Rally is a student’s personal tracker: each school or service-learning program decides which hours count and may still need its own forms.</p></div>`;
  return { status: 200, html: page('Hours report', body.replace(/<tr>/g, '<tr style="border-bottom:1px solid #F0E6DD;vertical-align:top">')) };
}

module.exports = { consentPage, adminPage, profilePage, reportPage };
