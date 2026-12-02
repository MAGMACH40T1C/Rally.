// Asks the server part (local helper or Vercel) for REAL places near the
// student's ZIP code or city. Only the ZIP or "City, ST" is sent.
import { isOnline, serverUrl } from './askAI';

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
    if (res.status === 404) return { status: isOnline() ? 'unavailable_online' : 'old_helper' };
    const data = await res.json().catch(() => ({}));
    const status = data.status || 'unavailable';
    return status === 'unavailable' && isOnline() ? { status: 'unavailable_online' } : data.status ? data : { status };
  } catch {
    return { status: isOnline() ? 'unavailable_online' : 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}

export const NEARBY_MESSAGES = {
  loading: 'Finding real places near you…',
  not_found: 'We couldn’t find that ZIP code or city. Tap “Change” on the home screen to fix it.',
  bad_location: 'Please set your ZIP code or city again with “Change” on the home screen.',
  unavailable: 'Couldn’t load nearby places right now. Make sure the Rally. AI helper is running, then try again.',
  unavailable_online: 'Couldn’t load nearby places right now. The map service may be busy, so please try again in a minute.',
  busy: 'Too many searches. Wait a minute and try again.',
  old_helper: 'The Rally. AI helper needs a restart. Close all the black Rally windows, then double-click Start Rally (Web).bat again.',
};
