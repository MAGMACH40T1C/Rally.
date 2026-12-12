// store.js — where Rally. keeps SHARED things (reviews and reports).
// SERVER ONLY.
//  • Online (Vercel): an Upstash Redis database connected in Vercel
//    (Storage → Upstash → Redis). Vercel adds its settings for you
//    (KV_REST_API_URL + KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL + _TOKEN).
//  • On your computer (local AI helper): a file, community-data.json.
// Both understand the same few Redis commands.

const fs = require('fs');
const path = require('path');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const FILE = process.env.RALLY_DATA_FILE || path.join(__dirname, '..', 'community-data.json');

class NotSetUp extends Error {}

// Online database (Upstash REST API: send a list of commands, get a list of results).
async function redisPipeline(commands) {
  const res = await fetch(`${URL_.replace(/\/+$/, '')}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`database answered ${res.status}`);
  const out = await res.json();
  return out.map((r) => {
    if (r.error) throw new Error(`database: ${r.error}`);
    return r.result;
  });
}

// Local file that acts like the database (for the helper on your computer).
function loadFile() {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    return {};
  }
}
function fileRun(db, [cmd, key, ...args]) {
  const now = Date.now();
  if (db[key] && db[key].exp && db[key].exp < now) delete db[key];
  const get = (type, empty) => (db[key] && db[key].type === type ? db[key].v : empty);
  const put = (type, v) => (db[key] = { ...(db[key] || {}), type, v });
  switch (cmd.toUpperCase()) {
    case 'LPUSH': {
      const l = get('list', []);
      l.unshift(...args.reverse());
      put('list', l);
      return l.length;
    }
    case 'LRANGE': {
      const l = get('list', []);
      const end = Number(args[1]) === -1 ? l.length : Number(args[1]) + 1;
      return l.slice(Number(args[0]), end);
    }
    case 'LTRIM': {
      const l = get('list', []);
      put('list', l.slice(Number(args[0]), Number(args[1]) + 1));
      return 'OK';
    }
    case 'HINCRBY': {
      const h = get('hash', {});
      h[args[0]] = String(Number(h[args[0]] || 0) + Number(args[1]));
      put('hash', h);
      return Number(h[args[0]]);
    }
    case 'HGETALL': {
      const h = get('hash', {});
      return Object.entries(h).flat();
    }
    case 'SADD': {
      const set = new Set(get('set', []));
      const before = set.size;
      args.forEach((a) => set.add(a));
      put('set', [...set]);
      return set.size - before;
    }
    case 'SCARD':
      return get('set', []).length;
    case 'SISMEMBER':
      return get('set', []).includes(args[0]) ? 1 : 0;
    case 'INCR': {
      const v = Number(get('str', 0)) + 1;
      put('str', v);
      return v;
    }
    case 'HSET': {
      const h = get('hash', {});
      for (let i = 0; i + 1 < args.length; i += 2) h[args[i]] = args[i + 1];
      put('hash', h);
      return 1;
    }
    case 'HGET':
      return get('hash', {})[args[0]] ?? null;
    case 'GET':
      return db[key] && db[key].type === 'str' ? String(db[key].v) : null;
    case 'SET': {
      put('str', args[0]);
      const ex = args.findIndex((a) => String(a).toUpperCase() === 'EX');
      if (ex !== -1) db[key].exp = now + Number(args[ex + 1]) * 1000;
      else delete db[key].exp;
      return 'OK';
    }
    case 'DEL': {
      const had = db[key] ? 1 : 0;
      delete db[key];
      return had;
    }
    case 'EXISTS':
      return db[key] ? 1 : 0;
    case 'TTL':
      return db[key] ? (db[key].exp ? Math.ceil((db[key].exp - now) / 1000) : -1) : -2;
    case 'SMEMBERS':
      return get('set', []);
    case 'SREM': {
      const set = new Set(get('set', []));
      let n = 0;
      args.forEach((a) => (set.delete(a) ? n++ : 0));
      put('set', [...set]);
      return n;
    }
    case 'LLEN':
      return get('list', []).length;
    case 'EXPIRE':
      if (db[key]) db[key].exp = now + Number(args[0]) * 1000;
      return 1;
    default:
      throw new Error(`unknown command ${cmd}`);
  }
}

function isSetUp() {
  if (URL_ && TOKEN) return true;
  // On Vercel, files don't last between visits, so a real database is needed there.
  return !process.env.VERCEL;
}

// Runs several commands in order. Returns their results.
async function run(commands) {
  if (URL_ && TOKEN) return redisPipeline(commands);
  if (process.env.VERCEL) throw new NotSetUp('No database connected in Vercel yet');
  const db = loadFile();
  const out = commands.map((c) => fileRun(db, c.map(String)));
  fs.writeFileSync(FILE, JSON.stringify(db));
  return out;
}

// A one-day cache in the database (used for map search answers).
function dayCache() {
  return {
    get: async (key) => {
      if (!isSetUp()) return null;
      const [t] = await run([['GET', key]]);
      return t ? JSON.parse(t) : null;
    },
    set: async (key, value) => {
      if (isSetUp()) await run([['SET', key, JSON.stringify(value), 'EX', 86400]]);
    },
  };
}

module.exports = { run, isSetUp, NotSetUp, dayCache };
