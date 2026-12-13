// Rally AI helper — runs on YOUR computer, for Expo Go (and local web testing).
// The AI connects through getKey() (KEYGEN_URL and KEYGEN_TOKEN from .env),
// and it asks the AI using ai/rallyAI.js,
// the same code the online Vercel function uses.
// Start it with:  npm run helper
// No chats are saved, and the key is never printed.

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { answerWithKey, readModel } = require('../ai/rallyAI');
const { findNearby } = require('../lib/nearby');
const { checkVolunteerPages } = require('../lib/volunteer');
const community = require('../lib/community');
const accounts = require('../lib/accounts');
const pages = require('../lib/pages');

const ROOT = path.join(__dirname, '..');
const PORT = 3001;
const STATUS_FILE = path.join(ROOT, 'helper-status.txt');

// Saves what happened last (never the key) so problems are easy to check.
function report(message) {
  const line = `[${new Date().toLocaleString()}] ${message}`;
  console.log(line);
  try {
    fs.writeFileSync(STATUS_FILE, line + '\n');
  } catch {}
}

// Load settings from .env: KEYGEN_URL and KEYGEN_TOKEN (for getKey()), plus the
// optional email settings (SMTP_USER, SMTP_PASS…) and map key (GEOAPIFY_API_KEY).
function loadKeygenSettings() {
  try {
    for (const l of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
      const m = l.match(/^\s*(KEYGEN_URL|KEYGEN_TOKEN|SMTP_USER|SMTP_PASS|SMTP_HOST|SMTP_PORT|MAIL_FROM|SUPPORT_EMAIL|GEOAPIFY_API_KEY)\s*=\s*(.*)$/);
      if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  } catch {}
  return Boolean(process.env.KEYGEN_URL && process.env.KEYGEN_TOKEN);
}

function keySourceText() {
  return loadKeygenSettings() ? 'connects through getKey() (KEYGEN_URL and KEYGEN_TOKEN found)' : 'NOT SET UP — put KEYGEN_URL and KEYGEN_TOKEN in .env';
}

function wifiAddress() {
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === 'IPv4' && !a.internal && !/vEthernet|VirtualBox|VMware|WSL/i.test(name)) found.push(a.address);
    }
  }
  return found.find((ip) => ip.startsWith('192.168.')) || found.find((ip) => ip.startsWith('10.')) || found[0] || 'localhost';
}

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

function readBody(req, max = 20000) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > max) reject(new Error('too big'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (req.method === 'GET' && req.url === '/health') {
    return send(res, 200, { ok: true, keyLoaded: loadKeygenSettings(), model: readModel() });
  }
  if (req.method === 'POST' && (req.url === '/community' || req.url === '/api/community')) {
    try {
      loadKeygenSettings(); // the comment safety check uses getKey()
      const answer = await community.handle(JSON.parse(await readBody(req)));
      if (answer.fix) report(`Key service problem: ${answer.message} | fix: ${answer.fix}`);
      const { fix, ...forScreen } = answer;
      return send(res, 200, forScreen);
    } catch (e) {
      report(`Community problem: ${e.message}`);
      return send(res, 502, { status: 'unavailable' });
    }
  }
  // Pages opened from emails: parent permission and support reviews.
  const pageUrl = new URL(req.url, 'http://localhost');
  const reportMatch = pageUrl.pathname.match(/^\/r\/([a-f0-9]{10})$/);
  if (reportMatch && req.method === 'GET') {
    try {
      const out = await pages.reportPage(reportMatch[1]);
      res.writeHead(out.status, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(out.html);
    } catch (e) {
      report(`Report page problem: ${e.message}`);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      return res.end('Something went wrong.');
    }
  }
  const shared = pageUrl.pathname.match(/^\/p\/([a-f0-9]{12})$/);
  if (shared && req.method === 'GET') {
    try {
      const out = await pages.profilePage(shared[1]);
      res.writeHead(out.status, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(out.html);
    } catch (e) {
      report(`Profile page problem: ${e.message}`);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      return res.end('Something went wrong.');
    }
  }
  if (['/api/consent', '/api/admin'].includes(pageUrl.pathname) && ['GET', 'POST'].includes(req.method)) {
    try {
      loadKeygenSettings();
      const params = Object.fromEntries(pageUrl.searchParams);
      if (req.method === 'POST') Object.assign(params, Object.fromEntries(new URLSearchParams(await readBody(req, 5000))));
      const make = pageUrl.pathname === '/api/consent' ? pages.consentPage : pages.adminPage;
      const out = await make(req.method, params);
      res.writeHead(out.status, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(out.html);
    } catch (e) {
      report(`Page problem: ${e.message}`);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      return res.end('Something went wrong.');
    }
  }
  if (req.method === 'POST' && (req.url === '/account' || req.url === '/api/account')) {
    try {
      loadKeygenSettings(); // the safety checks use getKey()
      const answer = await accounts.handle(JSON.parse(await readBody(req, 3000000)), { origin: `http://${req.headers.host || 'localhost:3001'}` });
      if (answer.fix) report(`Key service problem: ${answer.message} | fix: ${answer.fix}`);
      if (answer.log) report(`Account problem: ${answer.log}`);
      const { fix, log, ...forScreen } = answer;
      return send(res, 200, forScreen);
    } catch (e) {
      report(`Account problem: ${e.message}`);
      return send(res, 502, { status: 'unavailable' });
    }
  }
  if (req.method === 'POST' && (req.url === '/volunteer-check' || req.url === '/api/volunteer-check')) {
    try {
      const body = JSON.parse(await readBody(req));
      return send(res, 200, { checks: await checkVolunteerPages(body.websites) });
    } catch (e) {
      return send(res, 502, { error: 'check_failed' });
    }
  }
  if (req.method === 'POST' && (req.url === '/nearby' || req.url === '/api/nearby')) {
    try {
      const body = JSON.parse(await readBody(req));
      const answer = await findNearby(body.location, { check: checkVolunteerPages, radius: body.radius });
      report(`Nearby search: ${answer.status}${answer.area ? ` (${answer.area})` : ''}.`);
      return send(res, 200, answer);
    } catch (e) {
      report(`Nearby search problem: ${e.message}`);
      return send(res, 502, { status: 'unavailable', reason: String(e.message).slice(0, 300) });
    }
  }
  if (req.method === 'POST' && (req.url === '/match' || req.url === '/api/match')) {
    report('The app asked for matches. Asking OpenAI...');
    try {
      const body = JSON.parse(await readBody(req));
      loadKeygenSettings();
      const answer = await answerWithKey(body);
      if (answer.matches.length === 0) throw new Error('the AI gave no matches from the trusted list');
      report('OK: sent matches to the app.');
      return send(res, 200, answer);
    } catch (e) {
      if (e.name === 'KeygenError') {
        // error.message goes to the screen, error.fix goes to the log.
        report(`Key service problem: ${e.message} | fix: ${e.fix || '(none given)'}`);
        return send(res, 502, { error: 'keygen', message: e.message });
      }
      report(`Problem: ${e.message}`);
      return send(res, 502, { error: 'ai_unavailable' });
    }
  }
  send(res, 404, { error: 'not found' });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log('\n  The Rally AI helper is already running in another window. You can close this one.\n');
  } else {
    console.log('Helper problem:', e.message);
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('  Rally AI helper is running ✅');
  console.log(`  Phone address:  http://${wifiAddress()}:${PORT}`);
  console.log(`  AI key:  ${keySourceText()}`);
  console.log(`  AI model:  ${readModel()}`);
  console.log('  Leave this window open while you use the app.');
  console.log('');
  report(`Started. AI key: ${keySourceText()}. Model: ${readModel()}.`);
});
