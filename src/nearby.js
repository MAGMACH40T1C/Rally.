// Gets REAL places near the student's ZIP code or city. Only the ZIP or
// "City, ST" is used — never a name or address, and never the AI.
// 1. Asks the server part (local helper, or Vercel online).
// 2. If that fails, asks the free map services directly from this device,
//    because the map servers sometimes refuse busy cloud servers like Vercel's.
import { isOffline } from './online';
import { isOnline, serverUrl } from './askAI';
import { searchNearby, applyVolunteerChecks, websitesIn } from '../lib/nearby';

async function askServer(location, radius) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 40000);
  try {
    const res = await fetch(serverUrl('nearby'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ location: { kind: location.kind, label: location.label }, radius }),
    });
    // 404 = an old helper that doesn't know the nearby search yet.
    if (res.status === 404 && !isOnline()) return { status: 'old_helper' };
    const data = await res.json().catch(() => ({}));
    return data.status ? data : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  } finally {
    clearTimeout(timer);
  }
}

async function checkWebsites(websites) {
  if (!websites.length) return {};
  try {
    const res = await fetch(serverUrl('volunteer-check'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ websites }),
    });
    const data = await res.json();
    return data.checks || null;
  } catch {
    return null;
  }
}

export async function fetchNearby(location, radius) {
  if (!location) return { status: 'none' };
  if (isOffline()) return { status: 'offline' };
  const fromServer = await askServer(location, radius);
  if (['ok', 'not_found', 'bad_location', 'busy'].includes(fromServer.status)) return fromServer;

  // Backup: search straight from this device, then ask the server to check
  // the places' websites for volunteer pages (browsers can't read other sites).
  try {
    const direct = await searchNearby({ kind: location.kind, label: location.label }, radius);
    if (direct && direct.status === 'ok') return applyVolunteerChecks(direct, await checkWebsites(websitesIn(direct)));
    if (direct && direct.status) return direct;
  } catch {}
  if (fromServer.status === 'old_helper') return fromServer;
  if (isOffline()) return { status: 'offline' };
  return { status: isOnline() ? 'unavailable_online' : 'unavailable' };
}

export const NEARBY_MESSAGES = {
  offline: 'You’re offline. Nearby places will load when you’re back online.',
  loading: 'Searching for places nearby...',
  not_found: 'We couldn’t find that ZIP code or city. Tap “Change” on the home screen to fix it.',
  bad_location: 'Please set your ZIP code or city again with “Change” on the home screen.',
  unavailable: 'Couldn’t load nearby places right now. Make sure the Rally AI helper is running, then try again.',
  unavailable_online: 'Couldn’t load nearby places right now. The map service may be busy, so please try again.',
  busy: 'Too many searches. Wait a minute and try again.',
  old_helper: 'The Rally AI helper needs a restart. Close all the black Rally windows, then double-click Start Rally (Web).bat again.',
};
