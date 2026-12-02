// nearby.js — finds REAL places near the student's ZIP code or city.
// SERVER ONLY (local helper + Vercel function). Never uses the AI, so
// addresses can't be made up.
//  1. Turns a 5-digit ZIP or "City, ST" into a map point (Zippopotam.us, free).
//  2. Searches OpenStreetMap (Overpass API, free) for Rally.'s trusted kinds
//     of places within about 10 miles.
// Only the ZIP or city is sent to these services — never a name or address.
// Place data © OpenStreetMap contributors.

// This file also runs inside the app as a backup (see src/nearby.js), so it
// must work both on a server and in a browser or phone.
const IS_SERVER = typeof window === 'undefined';
const ENV = (typeof process !== 'undefined' && process.env) || {};
const ZIP_URL = ENV.RALLY_ZIP_URL || 'https://api.zippopotam.us/us';
const OVERPASS_URLS = ENV.RALLY_OVERPASS_URL
  ? [ENV.RALLY_OVERPASS_URL]
  : [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://overpass.private.coffee/api/interpreter',
    ];
const USER_AGENT = 'Rally-student-volunteer-app/1.0 (https://github.com/MAGMACH40T1C/Rally.)';
const RADIUS_M = 16000; // about 10 miles
const PER_TYPE = 5;

// How each trusted kind of place is found on OpenStreetMap.
// Kinds that aren't fixed places (charity runs, your own school) aren't searched.
const RULES = {
  library: { q: ['nwr["amenity"="library"]["name"]'], match: (t) => t.amenity === 'library' },
  'food-bank': {
    q: ['nwr["amenity"="food_bank"]["name"]', 'nwr["social_facility"="food_bank"]["name"]'],
    match: (t) => t.amenity === 'food_bank' || t.social_facility === 'food_bank',
  },
  'animal-shelter': { q: ['nwr["amenity"="animal_shelter"]["name"]'], match: (t) => t.amenity === 'animal_shelter' },
  parks: { q: ['nwr["leisure"="park"]["name"]'], match: (t) => t.leisure === 'park' },
  'senior-center': {
    q: ['nwr["amenity"="social_facility"]["social_facility:for"="senior"]["name"]', 'nwr["amenity"="community_centre"]["name"~"senior",i]'],
    match: (t) => (t.amenity === 'social_facility' && t['social_facility:for'] === 'senior') || (t.amenity === 'community_centre' && /senior/i.test(t.name)),
  },
  'youth-club': {
    q: ['nwr["name"~"boys (&|and) girls club|ymca|youth cent",i]["amenity"]', 'nwr["name"~"boys (&|and) girls club|ymca|youth cent",i]["leisure"]'],
    match: (t) => /boys (&|and) girls club|ymca|youth cent/i.test(t.name),
  },
  garden: {
    q: ['nwr["garden:type"="community"]["name"]'],
    match: (t) => t['garden:type'] === 'community',
  },
  'habitat-restore': { q: ['nwr["shop"]["name"~"restore",i]'], match: (t) => t.shop && /habitat|restore/i.test(t.name) },
  hospital: { q: ['nwr["amenity"="hospital"]["name"]'], match: (t) => t.amenity === 'hospital' },
  'art-music': { q: ['nwr["amenity"="arts_centre"]["name"]'], match: (t) => t.amenity === 'arts_centre' },
};

function cleanLocation(loc) {
  if (!loc || typeof loc !== 'object') return null;
  const label = String(loc.label || '').trim();
  if (loc.kind === 'zip' && /^\d{5}$/.test(label)) return { kind: 'zip', label };
  const m = label.match(/^([A-Za-z .'-]{2,30}),\s*([A-Z]{2})$/);
  if (loc.kind === 'city' && m) return { kind: 'city', label, city: m[1].trim(), state: m[2] };
  return null;
}

async function getJson(url, options = {}, ms = 25000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    // Browsers don't allow a custom User-Agent, so it's only sent from the server.
    const headers = { ...(IS_SERVER ? { 'User-Agent': USER_AGENT } : {}), ...(options.headers || {}) };
    const res = await fetch(url, { ...options, signal: controller.signal, headers });
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// ZIP or city -> map point.
async function findPoint(loc) {
  const url =
    loc.kind === 'zip'
      ? `${ZIP_URL}/${loc.label}`
      : `${ZIP_URL}/${loc.state.toLowerCase()}/${encodeURIComponent(loc.city.toLowerCase())}`;
  let data;
  try {
    data = await getJson(url, {}, 10000);
  } catch (e) {
    if (/ 404$/.test(e.message)) return null; // ZIP or city not found
    throw e;
  }
  const places = (data.places || []).filter((p) => p.latitude && p.longitude);
  if (places.length === 0) return null;
  const lat = places.reduce((s, p) => s + Number(p.latitude), 0) / places.length;
  const lon = places.reduce((s, p) => s + Number(p.longitude), 0) / places.length;
  const first = places[0];
  const name = loc.kind === 'zip' ? `${first['place name']}, ${first['state abbreviation']}` : loc.label;
  return { lat, lon, name };
}

function milesBetween(a, b) {
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function safeUrl(u) {
  let s = String(u || '').trim().split(/[;\s]/)[0];
  if (!s) return '';
  if (/^www\./i.test(s)) s = 'https://' + s;
  try {
    const url = new URL(s);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function addressOf(t) {
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const cityLine = [t['addr:city'], [t['addr:state'], t['addr:postcode']].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [street, cityLine].filter(Boolean).join(', ');
}

// A "sign up" link only when OpenStreetMap lists a volunteer page; otherwise the website.
function linksOf(t) {
  const volunteerKey = Object.keys(t).find((k) => /volunteer/i.test(k) && /(website|url)/i.test(k));
  return {
    signUp: volunteerKey ? safeUrl(t[volunteerKey]) : '',
    website: safeUrl(t.website || t['contact:website'] || t.url),
  };
}

function buildQuery(point) {
  const around = `(around:${RADIUS_M},${point.lat.toFixed(5)},${point.lon.toFixed(5)})`;
  const parts = Object.values(RULES).flatMap((r) => r.q.map((q) => `${q}${around};`));
  return `[out:json][timeout:14];(${parts.join('')});out center tags 400;`;
}

// Tries each OpenStreetMap server in turn (about 15 seconds each) if one is busy.
async function searchOverpass(query) {
  let lastError;
  const problems = [];
  for (const url of OVERPASS_URLS) {
    try {
      return await getJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
      }, 15000);
    } catch (e) {
      lastError = e;
      problems.push(e.name === 'AbortError' ? `${new URL(url).host} took too long` : e.message);
    }
  }
  const err = new Error(`Map search failed: ${problems.join('; ')}`);
  err.cause = lastError;
  throw err;
}

const cache = new Map(); // same ZIP/city within a day -> reuse the answer
const DAY = 24 * 60 * 60 * 1000;

async function findNearby(rawLocation) {
  const loc = cleanLocation(rawLocation);
  if (!loc) return { status: 'bad_location' };
  const hit = cache.get(loc.label);
  if (hit && Date.now() - hit.at < DAY) return hit.value;

  const point = await findPoint(loc);
  if (!point) return { status: 'not_found' };

  const data = await searchOverpass(buildQuery(point));
  const byType = Object.fromEntries(Object.keys(RULES).map((k) => [k, []]));
  const seen = new Set();
  for (const el of data.elements || []) {
    const t = el.tags || {};
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!t.name || lat == null || lon == null) continue;
    if (['private', 'no'].includes(t.access)) continue;
    for (const [type, rule] of Object.entries(RULES)) {
      const key = `${type}|${t.name.toLowerCase()}`;
      if (!rule.match(t) || seen.has(key)) continue;
      seen.add(key);
      byType[type].push({
        name: t.name.slice(0, 80),
        address: addressOf(t).slice(0, 120),
        miles: Math.round(milesBetween(point, { lat, lon }) * 10) / 10,
        ...linksOf(t),
      });
    }
  }
  for (const type of Object.keys(byType)) {
    // Places with a full address first, then nearest first.
    byType[type] = byType[type]
      .sort((a, b) => (b.address ? 1 : 0) - (a.address ? 1 : 0) || a.miles - b.miles)
      .slice(0, PER_TYPE);
  }

  const value = { status: 'ok', area: point.name, byType, source: '© OpenStreetMap contributors' };
  cache.set(loc.label, { at: Date.now(), value });
  return value;
}

module.exports = { findNearby, cleanLocation };
