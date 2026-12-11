// moderate.js — rules that keep personal info and rude words out of anything
// other people can see (nicknames, bios, sponsor posts) and out of report notes.
// SERVER ONLY. The AI check (lib/ai.js) runs after these rules.

const PERSONAL_INFO = [
  [/\d[\d\s().-]{5,}\d/, 'Please don’t include phone numbers or other long numbers.'],
  [/\S+@\S+\.\S+|@\w{2,}/, 'Please don’t include emails or social media handles.'],
  [/https?:\/\/|www\.|\.(com|org|net|io|me|gg|co)\b/i, 'Please don’t include links.'],
  [/\b(snap(chat)?|insta(gram)?|tiktok|discord|kik|whatsapp|telegram|facebook|fb|venmo|cash ?app)\b/i, 'Please don’t include social media or app names to contact you.'],
  [/\b(text|call|dm|message|add|follow|meet) (me|up)\b|\bmy (number|phone|address|house|school|insta|snap|account)\b/i, 'Please don’t ask people to contact or meet you.'],
  [/\b\d+\s+\w+\s+(st|street|ave|avenue|rd|road|ln|lane|dr|drive|blvd|ct|court|way)\b/i, 'Please don’t include addresses.'],
  [/\b(i live|i go to|my school is|my name is|i'?m \d{1,2}\b)/i, 'Please don’t share personal details about yourself.'],
];

// Report notes may describe what happened ("someone asked for my address"),
// so they only block actual personal info: numbers, emails, handles, links, street addresses.
function noteProblem(text) {
  for (const i of [0, 1, 2, 5]) if (PERSONAL_INFO[i][0].test(text)) return PERSONAL_INFO[i][1];
  return null;
}

// A short list of rude words for a kids' app (the AI check catches worse things).
const RUDE = /\b(stupid|dumb|idiot|loser|shut up|sucks?|crap|damn|hell|wtf|stfu|f+u+c+k\w*|sh+i+t\w*|b+i+t+c+h\w*|a+s+s+h+o+l+e\w*|bastard|retard\w*|sexy?|nude|porn\w*|weed|vape|beer|drunk)\b/i;

// Public text written by a person (bios, nicknames): no personal info, no rude words.
function ruleProblem(text) {
  for (const [re, msg] of PERSONAL_INFO) if (re.test(text)) return msg;
  if (RUDE.test(text)) return 'Please keep it kind and appropriate — no rude words.';
  return null;
}

// Sponsor posts: no contact info or links (sign-ups happen inside Rally.), no rude words.
// (The address is checked separately.)
function postProblem(text) {
  for (const i of [0, 1, 2, 3, 4]) if (PERSONAL_INFO[i][0].test(text)) {
    return 'Posts can’t include phone numbers, emails, links, social media or “contact me” requests. Volunteers sign up inside Rally.';
  }
  if (RUDE.test(text)) return 'Please keep the post appropriate for all ages.';
  return null;
}

module.exports = { noteProblem, ruleProblem, postProblem };
