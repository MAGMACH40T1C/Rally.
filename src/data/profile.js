// The two start questions: nickname and general location.
// SAFETY: location must be a 5-digit ZIP code or "City, State" only.
// Anything that looks like a street address is refused. The location is kept
// only on this device and is never sent to the AI.

export { nicknameProblem } from './checklist';

export const EMPTY_PROFILE = { nickname: '', location: null };

const STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky',
  LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota',
  OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
  SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico',
};

// Words that mean someone is typing a street, not a town.
const STREET_WORDS = /\b(street|st|avenue|ave|road|rd|lane|ln|drive|dr|boulevard|blvd|court|ct|way|place|pl|apt|apartment|unit|suite|circle|cir|highway|hwy|terrace|parkway|pkwy)\.?$/i;

function stateCode(text) {
  const t = text.trim().replace(/\./g, '');
  if (STATES[t.toUpperCase()]) return t.toUpperCase();
  const found = Object.entries(STATES).find(([, name]) => name.toLowerCase() === t.toLowerCase());
  return found ? found[0] : null;
}

const titleCase = (t) => t.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s'-])\S/g, (c) => c.toUpperCase());

// Returns { location } when OK, or { problem } with a friendly message.
export function checkLocation(input) {
  const text = String(input || '').trim();
  if (!text) return { problem: 'Type your ZIP code, or your city and state.' };

  // A ZIP code: exactly 5 digits, nothing else.
  if (/^\d+$/.test(text)) {
    return /^\d{5}$/.test(text)
      ? { location: { kind: 'zip', label: text } }
      : { problem: 'A ZIP code has exactly 5 numbers, like 10001.' };
  }

  // Any number mixed with letters could be a house number, so it's refused.
  if (/\d/.test(text)) {
    return { problem: 'Please don’t type a street address. Just a 5-digit ZIP code, or your city and state.' };
  }

  const parts = text.split(',');
  if (parts.length !== 2) return { problem: 'Write it like this: City, State (for example: Austin, TX).' };
  const [cityRaw, stateRaw] = parts;
  const city = cityRaw.trim();
  if (!/^[A-Za-z .'-]{2,30}$/.test(city)) return { problem: 'Please check the city name. Use letters only.' };
  if (STREET_WORDS.test(city)) {
    return { problem: 'That looks like a street. Please type only your city and state, never your home address.' };
  }
  const code = stateCode(stateRaw);
  if (!code) return { problem: 'Please check the state. You can use its name or two letters, like TX.' };

  return { location: { kind: 'city', label: `${titleCase(city)}, ${code}` } };
}

// "near Austin, TX" or "near ZIP 10001"
export function nearText(location) {
  if (!location) return 'near you';
  return location.kind === 'zip' ? `near ZIP ${location.label}` : `near ${location.label}`;
}
