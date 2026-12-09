// moderate.js — keeps personal info out of safety-report notes.
// SERVER ONLY. Notes may describe what happened ("someone asked for my address"),
// so they only block actual personal info: long numbers, emails/handles, links,
// street addresses.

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

module.exports = { noteProblem };
