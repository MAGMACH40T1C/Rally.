// mine.js — things saved ONLY on this device: favorite places, volunteer days,
// the stars I gave each place,
// (for reminders), places this person reported (hidden for them), and a random
// device code (not a name or phone number) used for reviews and reports.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = { ratings: 'rally.ratings.v1', favorites: 'rally.favorites.v1', events: 'rally.events.v1', hidden: 'rally.hidden.v1', device: 'rally.device.v1' };

// The same place always gets the same key: its name + address.
export function placeKey(p) {
  return `${p.name}|${p.address || ''}`.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 200);
}

// Only the parts of a place we need to keep.
export function slimPlace(p, type) {
  return {
    key: placeKey(p),
    type,
    name: p.name,
    address: p.address || '',
    miles: p.miles,
    confirmed: Boolean(p.confirmed),
    volunteerUrl: p.volunteerUrl || '',
    website: p.website || '',
  };
}

async function load(name, empty) {
  try {
    const t = await AsyncStorage.getItem(KEYS[name]);
    return t ? JSON.parse(t) : empty;
  } catch {
    return empty;
  }
}
function save(name, value) {
  AsyncStorage.setItem(KEYS[name], JSON.stringify(value)).catch(() => {});
}

export async function loadMine() {
  const [favorites, events, hidden, ratings] = await Promise.all([load('favorites', []), load('events', []), load('hidden', []), load('ratings', {})]);
  return { favorites, events, hidden, ratings };
}
export const saveFavorites = (v) => save('favorites', v);
export const saveEvents = (v) => save('events', v);
export const saveHidden = (v) => save('hidden', v);
export const saveRatings = (v) => save('ratings', v); // { placeKey: stars } — the stars I gave

let deviceCache = null;
export async function deviceId() {
  if (deviceCache) return deviceCache;
  let id = await load('device', '');
  if (!/^[a-z0-9-]{8,40}$/.test(id)) {
    id = 'd-' + Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    save('device', id);
  }
  deviceCache = id;
  return id;
}
