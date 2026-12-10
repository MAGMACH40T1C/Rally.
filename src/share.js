// share.js — shares a volunteer place with a friend.
// Shares only the place (name, address and its own link) — never the
// student's nickname or location.
import { Platform, Share } from 'react-native';

export function shareMessage(place) {
  // Only ever the volunteer sign-up page, never just a homepage.
  const link = place.volunteerUrl || '';
  const lines = [`Let’s volunteer at ${place.name}!`];
  if (place.address) lines.push(place.address);
  if (link) lines.push(`Volunteer sign-up: ${link}`);
  if (Platform.OS === 'web' && typeof window !== 'undefined' && !/localhost|127\.0\.0\.1|^192\.168|^10\./.test(window.location.hostname)) {
    lines.push(`Found on Rally.: ${window.location.origin}`);
  } else {
    lines.push('Found on Rally.');
  }
  return { text: lines.join('\n'), link };
}

// Returns 'shared', 'copied' or 'failed'.
export async function sharePlace(place) {
  const { text, link } = shareMessage(place);
  try {
    if (Platform.OS !== 'web') {
      await Share.share({ message: text, url: link || undefined, title: place.name });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ title: place.name, text, url: link || undefined });
      return 'shared';
    }
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}
