// Uses getKey() to list the OpenAI models this project can use, finds the one
// with "luna" in its name, and writes it into NOTES.md.
// Reads KEYGEN_URL and KEYGEN_TOKEN from .env. Never prints the token or the key.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RESULT = path.join(ROOT, 'luna-result.txt');

function loadEnv() {
  try {
    for (const l of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
      const m = l.match(/^\s*(KEYGEN_URL|KEYGEN_TOKEN)\s*=\s*(.*)$/);
      if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  } catch {}
}

function hide(s) {
  let out = String(s || '');
  if (process.env.KEYGEN_TOKEN) out = out.split(process.env.KEYGEN_TOKEN).join('[token]');
  return out.replace(/sk-[\w-]+/g, 'sk-…');
}

function finish(line) {
  fs.writeFileSync(RESULT, line + '\n');
  console.log('\n  ' + line + '\n');
}

(async () => {
  loadEnv();

  // Watch the key service's reply so its error.message and error.fix can be shown.
  let serviceError = null;
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    const res = await realFetch(url, opts);
    if (String(url) === process.env.KEYGEN_URL && !res.ok) {
      try {
        const j = JSON.parse(await res.clone().text());
        serviceError = j.error || j;
      } catch {}
    }
    return res;
  };

  try {
    const { getKey } = require('../ai/getKey');
    const key = await getKey();
    const res = await realFetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}` } });
    const data = await res.json();
    if (!res.ok) {
      const e = data.error || {};
      return finish(`FAILED (OpenAI) | message: ${hide(e.message)} | fix: ${hide(e.fix || '')}`);
    }
    const luna = data.data.map((m) => m.id).filter((id) => /luna/i.test(id));
    if (luna.length === 0) return finish('FAILED | message: no model with "luna" in its name | fix: none given');

    const notesPath = path.join(ROOT, 'NOTES.md');
    let notes = fs.existsSync(notesPath) ? fs.readFileSync(notesPath, 'utf8') : '# Notes\n';
    const line = `- Luna model: ${luna[0]}`;
    if (/^- Luna model:.*$/m.test(notes)) notes = notes.replace(/^- Luna model:.*$/m, line);
    else if (/^## Settings\s*$/m.test(notes)) notes = notes.replace(/^## Settings\s*$/m, `## Settings\n${line}`);
    else notes = notes.trimEnd() + `\n\n${line}\n`;
    fs.writeFileSync(notesPath, notes);
    finish(`OK | ${luna[0]}`);
  } catch (e) {
    const se = serviceError || {};
    finish(`FAILED | message: ${hide(se.message || e.message)} | fix: ${hide(se.fix || '')}`);
  }
})();
