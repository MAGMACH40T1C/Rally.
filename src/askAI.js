// askAI.js — the ONLY place in the app that talks to the AI.
// The app never holds the OpenAI key.
//  • Expo Go: asks the Rally AI helper running on your computer.
//  • Web (online): asks the Vercel function at /api/match.
//  • Web on your own computer (localhost): asks the local AI helper,
//    because Expo's local web server doesn't run Vercel functions.

import { isOffline, offlineMessage } from './online';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { PLACES, getPlace } from './data/places';
import { AGE_GROUPS, describeAnswers } from './data/checklist';
import { language } from './i18n';

const HELPER_PORT = 3001;

class ShowOnScreen extends Error {}

// True when running as the website on Vercel (not on your own computer).
export function isOnline() {
  return serverUrl('x').startsWith('/');
}

const ONLINE_ERROR = 'Rally couldn’t reach the AI right now. Please try again in a minute.';

export const FRIENDLY_ERROR =
  'Rally couldn’t reach the AI right now. Please check KEYGEN_URL and KEYGEN_TOKEN in .env, and that the Rally AI helper is running on your computer (and that your phone is on the same Wi-Fi).';

// Where the server part lives: the local helper, or the Vercel function online.
export function serverUrl(name) {
  if (Platform.OS === 'web') {
    const host = window.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1' || /^(192\.168|10)\./.test(host);
    return isLocal ? `http://${host}:${HELPER_PORT}/${name}` : `/api/${name}`;
  }
  // Expo Go tells us the computer's Wi-Fi address (like 192.168.1.20:8081).
  const hostUri = Constants.expoConfig?.hostUri || '';
  const host = hostUri.split(':')[0] || 'localhost';
  return `http://${host}:${HELPER_PORT}/${name}`;
}

export const aiUrl = () => serverUrl('match');

// Only places the student is old enough for (with a trusted adult).
export function placesForAge(ageGroupId) {
  const group = AGE_GROUPS.find((g) => g.id === ageGroupId);
  const maxAge = group ? group.maxAge : 17;
  return PLACES.filter((p) => p.minAgeWithAdult <= maxAge);
}

export async function findMatches(answers) {
  const allowedIds = new Set(placesForAge(answers.ageGroup).map((p) => p.id));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(aiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ ageGroup: answers.ageGroup, checklist: describeAnswers(answers), language: language() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // The key service's error.message is shown on screen as it is.
      if (data.error === 'keygen' && data.message) throw new ShowOnScreen(data.message);
      throw new Error('helper error');
    }

    // Safety check: keep only places on Rally's trusted list for this age.
    const matches = (data.matches || [])
      .filter((m) => m && allowedIds.has(m.id))
      .map((m) => ({ place: getPlace(m.id), why: String(m.why || '') }))
      .slice(0, 4);
    if (matches.length === 0) throw new Error('no matches');

    return {
      intro: String(data.intro || 'Nice choices!'),
      matches,
      tip: String(data.tip || 'Always go with a trusted adult and check the place’s age rules.'),
    };
  } catch (e) {
    if (e instanceof ShowOnScreen) throw new Error(e.message);
    throw new Error(isOffline() ? offlineMessage() : isOnline() ? ONLINE_ERROR : FRIENDLY_ERROR);
  } finally {
    clearTimeout(timer);
  }
}
