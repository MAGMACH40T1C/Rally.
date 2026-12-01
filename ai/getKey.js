// getKey.js — gets the OpenAI key on the server (Vercel) at the moment it's needed.
// It asks the key service at KEYGEN_URL, proving who we are with KEYGEN_TOKEN.
// Both come ONLY from Vercel environment variables. Nothing here is ever
// printed, sent to the app, or saved in a file.

let cached = { key: '', until: 0 };
const CACHE_MS = 5 * 60 * 1000; // reuse the key for 5 minutes

async function getKey() {
  if (cached.key && Date.now() < cached.until) return cached.key;

  const url = process.env.KEYGEN_URL;
  const token = process.env.KEYGEN_TOKEN;
  if (!url || !token) throw new Error('KEYGEN_URL or KEYGEN_TOKEN is not set in Vercel');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json, text/plain' },
    });
    if (!res.ok) {
      throw new Error(
        res.status === 401 || res.status === 403
          ? `The key service refused KEYGEN_TOKEN (${res.status})`
          : `The key service gave error ${res.status}`
      );
    }

    // Works if the service answers with JSON like {"key":"sk-..."}
    // (or apiKey / api_key / value), or with just the key as plain text.
    const text = (await res.text()).trim();
    let key = text;
    try {
      const j = JSON.parse(text);
      key = typeof j === 'string' ? j : j.key || j.apiKey || j.api_key || j.value || j.data?.key || '';
    } catch {}
    key = String(key || '').trim();
    if (!key) throw new Error('The key service answered, but no key was in its reply');

    cached = { key, until: Date.now() + CACHE_MS };
    return key;
  } finally {
    clearTimeout(timer);
  }
}

// If OpenAI says a key is bad, forget it so the next request asks for a fresh one.
function forgetKey() {
  cached = { key: '', until: 0 };
}

module.exports = { getKey, forgetKey };
