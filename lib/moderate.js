// moderate.js — checks a review comment BEFORE anyone else can see it.
// SERVER ONLY. Two checks:
//  1. Rules: no personal info (phone numbers, emails, addresses, links,
//     social media handles, "text me"/"DM me"), no rude words.
//  2. OpenAI's free moderation check (through getKey()) for bullying,
//     hate, sexual content, violence and self-harm.
// If the check can't run, the comment is NOT posted.

const { getKey } = require('../ai/getKey');

const MOD_URL = process.env.RALLY_MODERATION_URL || 'https://api.openai.com/v1/moderations';

const PERSONAL_INFO = [
  [/\d[\d\s().-]{5,}\d/, 'Please don’t include phone numbers or other long numbers.'],
  [/\S+@\S+\.\S+|@\w{2,}/, 'Please don’t include emails or social media handles.'],
  [/https?:\/\/|www\.|\.(com|org|net|io|me|gg|co)\b/i, 'Please don’t include links.'],
  [/\b(snap(chat)?|insta(gram)?|tiktok|discord|kik|whatsapp|telegram|facebook|fb|venmo|cash ?app)\b/i, 'Please don’t include social media or app names to contact you.'],
  [/\b(text|call|dm|message|add|follow|meet) (me|up)\b|\bmy (number|phone|address|house|school|insta|snap|account)\b/i, 'Please don’t ask people to contact or meet you.'],
  [/\b\d+\s+\w+\s+(st|street|ave|avenue|rd|road|ln|lane|dr|drive|blvd|ct|court|way)\b/i, 'Please don’t include addresses.'],
  [/\b(i live|i go to|my school is|my name is|i'?m \d{1,2}\b)/i, 'Please don’t share personal details about yourself.'],
];

// A short list of rude words for a kids' app (the AI check catches worse things).
const RUDE = /\b(stupid|dumb|idiot|loser|shut up|sucks?|crap|damn|hell|wtf|stfu|f+u+c+k\w*|sh+i+t\w*|b+i+t+c+h\w*|a+s+s+h+o+l+e\w*|bastard|retard\w*)\b/i;

function ruleProblem(text) {
  for (const [re, msg] of PERSONAL_INFO) if (re.test(text)) return msg;
  if (RUDE.test(text)) return 'Please keep it kind — no rude words.';
  return null;
}

// Returns { ok: true } or { ok: false, problem: 'message for the screen' }.
// Throws if the AI check can't run (so nothing gets posted unchecked).
async function checkComment(text) {
  const clean = String(text || '').trim();
  if (!clean) return { ok: true };
  if (clean.length > 200) return { ok: false, problem: 'Please keep it under 200 characters.' };
  const rule = ruleProblem(clean);
  if (rule) return { ok: false, problem: rule };

  const key = await getKey();
  const res = await fetch(MOD_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'omni-moderation-latest', input: clean }),
  });
  if (!res.ok) throw new Error(`moderation check answered ${res.status}`);
  const data = await res.json();
  if (data.results && data.results[0] && data.results[0].flagged) {
    return { ok: false, problem: 'That comment can’t be posted. Please keep it kind and about the volunteer place.' };
  }
  return { ok: true };
}

// Report notes may describe what happened ("someone asked for my address"),
// so they only block actual personal info: numbers, emails, handles, links, street addresses.
function noteProblem(text) {
  for (const i of [0, 1, 2, 5]) if (PERSONAL_INFO[i][0].test(text)) return PERSONAL_INFO[i][1];
  return null;
}

module.exports = { checkComment, ruleProblem, noteProblem };
