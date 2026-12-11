// ai.js — small helpers for the SERVER to ask OpenAI things (through getKey()).
//  • moderate(): OpenAI's free safety check for text or a picture.
//  • askJSON(): asks the model (from NOTES.md) and gets JSON back. Can include a picture.
// If OpenAI can't be reached, these throw — callers then refuse to post anything
// unchecked.

const { getKey, forgetKey } = require('../ai/getKey');
const { readModel } = require('../ai/rallyAI');

const CHAT_URL = process.env.RALLY_OPENAI_URL || 'https://api.openai.com/v1/chat/completions';
const MOD_URL = process.env.RALLY_MODERATION_URL || 'https://api.openai.com/v1/moderations';

async function post(url, body) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const key = await getKey();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
      });
      if (res.status === 401 && attempt === 0) {
        forgetKey(); // OpenAI turned the key down: ask getKey() for a new one, once
        continue;
      }
      if (!res.ok) throw new Error(`OpenAI answered ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('OpenAI turned the key down');
}

// input: a string, or { image: 'data:image/jpeg;base64,...' }, or both { text, image }.
// Returns { flagged, categories }.
async function moderate(input) {
  const parts = [];
  if (typeof input === 'string') parts.push({ type: 'text', text: input });
  else {
    if (input.text) parts.push({ type: 'text', text: input.text });
    if (input.image) parts.push({ type: 'image_url', image_url: { url: input.image } });
  }
  const data = await post(MOD_URL, { model: 'omni-moderation-latest', input: parts });
  const r = (data.results && data.results[0]) || {};
  return { flagged: Boolean(r.flagged), categories: r.categories || {} };
}

// system: instructions. text: the question. image (optional): data URL.
async function askJSON(system, text, image) {
  const content = image ? [{ type: 'text', text }, { type: 'image_url', image_url: { url: image } }] : text;
  const data = await post(CHAT_URL, {
    model: readModel(),
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: system },
      { role: 'user', content },
    ],
  });
  return JSON.parse((data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '{}');
}

module.exports = { moderate, askJSON };
