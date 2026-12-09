// community.js — asks the server part for shared reviews and sends reports.
import { serverUrl } from './askAI';
import { deviceId } from './mine';

export const NOT_SET_UP =
  'Reviews and reports aren’t switched on yet. (The app owner needs to connect a database in Vercel.)';
export const UNAVAILABLE = 'Couldn’t reach Rally. right now. Please try again in a minute.';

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
    return { ok: false, message: UNAVAILABLE };
  }
}

export const getSummaries = (keys) => call('summaries', { keys });
export const getReviews = (key) => call('reviews', { key });
export const postReview = (key, rating, text) => call('review', { key, rating, text });
export const reportPlace = (key, name, reason, note) => call('report', { key, name, reason, note });
export const reportReview = (reviewId) => call('report-review', { reviewId });

export const REPORT_REASONS = [
  { id: 'unsafe', label: '⚠️ It feels unsafe' },
  { id: 'not-real', label: '❓ It’s not a real place' },
  { id: 'personal-info', label: '🔒 It asks for personal info or money' },
  { id: 'wrong-info', label: '📍 Wrong address or link' },
  { id: 'other', label: '💬 Something else' },
];
