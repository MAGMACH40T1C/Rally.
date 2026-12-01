// getKey.js — the AI connects through MindDo using getKey().
// SERVER ONLY: used by the local AI helper (helper/server.js) and the Vercel
// function (api/match.js). The app/page never calls this and never sees the key.
//
// It sends POST KEYGEN_URL + /api/lookup-key with KEYGEN_TOKEN as the bearer
// token. The reply is JSON: { apiKey, expiresAt }. The same apiKey is reused
// until expiresAt, then a new one is asked for. If OpenAI turns the apiKey down,
// call forgetKey() and getKey() asks for a new one.
// On an error reply { error: { message, fix } } it tries only once and throws
// a KeygenError carrying message (for the screen) and fix (for the log).
// Uses Node's built-in fetch, so no extra packages are needed.

class KeygenError extends Error {
  constructor(message, fix) {
    super(message || 'The key service had a problem.');
    this.name = 'KeygenError';
    this.fix = fix || '';
  }
}

let cached = { apiKey: '', expiresAtMs: 0 };

// expiresAt may be a date string, or a number in seconds or milliseconds.
function toMs(expiresAt) {
  if (typeof expiresAt === 'number') return expiresAt < 1e12 ? expiresAt * 1000 : expiresAt;
  if (/^\d+$/.test(String(expiresAt || ''))) return toMs(Number(expiresAt));
  const t = Date.parse(expiresAt);
  return Number.isNaN(t) ? 0 : t;
}

async function getKey() {
  // Reuse the same apiKey until expiresAt (minus a 30-second safety margin).
  if (cached.apiKey && Date.now() < cached.expiresAtMs - 30000) return cached.apiKey;

  const base = process.env.KEYGEN_URL;
  const token = process.env.KEYGEN_TOKEN;
  if (!base || !token || base === 'paste-here' || token === 'paste-here') {
    throw new KeygenError('The AI isn’t set up yet.', 'Put KEYGEN_URL and KEYGEN_TOKEN in .env (or in Vercel’s Environment Variables).');
  }

  const url = base.replace(/\/+$/, '') + '/api/lookup-key';
  let res;
  let data = {};
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: '{}',
    });
  } catch (e) {
    throw new KeygenError('Couldn’t reach the key service.', `Check your internet connection and that KEYGEN_URL is right (${e.cause?.code || e.message}).`);
  }
  try {
    data = await res.json();
  } catch {}

  if (!res.ok || data.error) {
    const err = data.error || {};
    throw new KeygenError(err.message || `The key service gave error ${res.status}.`, err.fix || '');
  }
  if (!data.apiKey) throw new KeygenError('The key service didn’t send an apiKey.', 'Check the key service.');

  cached = { apiKey: data.apiKey, expiresAtMs: toMs(data.expiresAt) || Date.now() + 5 * 60 * 1000 };
  return cached.apiKey;
}

// Call this when OpenAI turns the apiKey down, so the next getKey() asks for a new one.
function forgetKey() {
  cached = { apiKey: '', expiresAtMs: 0 };
}

module.exports = { getKey, forgetKey, KeygenError };
