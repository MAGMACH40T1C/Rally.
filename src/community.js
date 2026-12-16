// community.js — asks the server part for shared star ratings and sends reports.
import { isOffline, offlineMessage } from './online';
import { serverUrl } from './askAI';
import { deviceId } from './mine';

export const NOT_SET_UP =
  'Ratings and reports aren’t switched on yet. (The app owner needs to connect a database in Vercel.)';
export const UNAVAILABLE = 'Couldn’t reach Rally right now. Please try again in a minute.';

async function call(action, body = {}) {
  try {
    const res = await fetch(serverUrl('community'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, device: await deviceId(), ...body }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.status === 'not_set_up') return { ok: false, message: NOT_SET_UP, notSetUp: true };
    if (data.status === 'ok') return { ok: true, ...data };
    if (data.status === 'error') return { ok: false, message: data.message || UNAVAILABLE };
    return { ok: false, message: UNAVAILABLE };
  } catch {
    if (isOffline()) return { ok: false, message: offlineMessage() };
    return { ok: false, message: UNAVAILABLE };
  }
}

export const getSummaries = (keys) => call('summaries', { keys });
export const ratePlace = (key, rating) => call('rate', { key, rating });
export const reportPlace = (key, name, reason, note) => call('report', { key, name, reason, note });
export const tagPlace = (key, tags) => call('tags', { key, tags });

export const REPORT_REASONS = [
  { id: 'unsafe', label: 'It feels unsafe', icon: 'warning-outline' },
  { id: 'not-real', label: 'It’s not a real place', icon: 'help-circle-outline' },
  { id: 'personal-info', label: 'It asks for personal info or money', icon: 'lock-closed-outline' },
  { id: 'wrong-info', label: 'Wrong address or link', icon: 'location-outline' },
  { id: 'other', label: 'Something else', icon: 'chatbubble-outline' },
];
