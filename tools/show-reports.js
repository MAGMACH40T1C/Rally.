// Shows the newest safety reports people sent.  Run:  npm run reports
// On your computer it reads community-data.json. To read the ONLINE reports,
// copy KV_REST_API_URL and KV_REST_API_TOKEN from Vercel into .env first.
const fs = require('fs');
const path = require('path');

try {
  for (const l of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*(KV_REST_API_URL|KV_REST_API_TOKEN|UPSTASH_REDIS_REST_URL|UPSTASH_REDIS_REST_TOKEN)\s*=\s*(.*)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
} catch {}

const store = require('../lib/store');
const REASONS = { unsafe: 'Feels unsafe', 'not-real': 'Not a real place', 'personal-info': 'Asks for personal info/money', 'wrong-info': 'Wrong address/link', other: 'Something else', review: 'Reported a comment' };

store
  .run([['LRANGE', 'reportlog', 0, 49]])
  .then(([list]) => {
    const where = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL ? 'online database' : 'this computer';
    console.log(`\n  Newest safety reports (${where}):\n`);
    if (!list || !list.length) return console.log('  No reports yet. 🎉\n');
    for (const raw of list) {
      const r = JSON.parse(raw);
      console.log(`  ${new Date(r.at).toLocaleString()}  —  ${REASONS[r.reason] || r.reason}`);
      console.log(`     ${r.place || 'Comment id ' + r.review}${r.note ? `\n     Note: "${r.note}"` : ''}\n`);
    }
  })
  .catch((e) => console.log('Couldn’t read reports:', e.message));
