// Asks the server part (local helper or Vercel) for REAL places near the
// student's ZIP code or city. Only the ZIP or "City, ST" is sent.
import { serverUrl } from './askAI';

export async function fetchNearby(location) {
  if (!location) return { status: 'none' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 40000);
  try {
    const res = await fetch(serverUrl('nearby'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ location: { kind: location.kind, label: location.label } }),
    });
    // 404 = an old helper that doesn't know the nearby search yet.
    if (res.status === 404) return { status: 'old_helper' };
    const data = await res.json().catch(() => ({}));
    return data.status ? data : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}

export const NEARBY_MESSAGES = {
  loading: 'Finding real places near you…',
  not_found: 'We couldn’t find that ZIP code or city. Tap “Change” on the home screen to fix it.',
  bad_location: 'Please set your ZIP code or city again with “Change” on the home screen.',
  unavailable: 'Couldn’t load nearby places right now. Make sure the Rally. AI helper is running, then try again.',
  busy: 'Too many searches. Wait a minute and try again.',
  old_helper: 'The Rally. AI helper needs a restart. Close all the black Rally windows, then double-click Start Rally (Web).bat again.',
};
