// nearby.js — finds REAL places near the student's ZIP code or city.
// Runs on the server (local helper + Vercel function) and, as a backup,
// inside the app. Never uses the AI, so addresses can't be made up.
//  1. Turns a 5-digit ZIP or "City, ST" into a map point (Zippopotam.us, free).
//  2. Searches OpenStreetMap's Nominatim place search (free) for Rally's
//     trusted kinds of places within about 10 miles. Nominatim allows one
//     search per second, so searches run one after another.
// Only the ZIP or city (and a map box around it) is sent — never a name or address.
// Place data © OpenStreetMap contributors.
//
// For a published app: Nominatim's free service only allows light use (1 search
// a second). Set GEOAPIFY_API_KEY (Vercel env / .env) and the SERVER uses
// Geoapify instead, a map service made for apps (free plan: 3,000 searches a
// day; same OpenStreetMap places). Answers are also kept for a day in the
// database, so the same ZIP is only searched once a day for everyone.

const IS_SERVER = typeof window === 'undefined';
const ENV = (typeof process !== 'undefined' && process.env) || {};
const ZIP_URL = ENV.RALLY_ZIP_URL || 'https://api.zippopotam.us/us';
const SEARCH_URL = ENV.RALLY_SEARCH_URL || 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'Rally-student-volunteer-app/1.0 (https://github.com/MAGMACH40T1C/Rally.)';
const PAUSE_MS = ENV.RALLY_SEARCH_PAUSE_MS != null ? Number(ENV.RALLY_SEARCH_PAUSE_MS) : 1100;
const BOX_MILES = 10; // default search radius (Settings can pick 3–20 miles)
const radiusOf = (r) => Math.min(20, Math.max(3, Math.round(Number(r) || BOX_MILES)));
const GEO_KEY = IS_SERVER ? ENV.GEOAPIFY_API_KEY || '' : ''; // never in the app
const GEO_URL = ENV.RALLY_GEOAPIFY_URL || 'https://api.geoapify.com';
const GEO_PAUSE_MS = 220; // Geoapify's free plan allows 5 searches a second
const PER_TYPE = 5; // shown per kind of place
const CANDIDATES = 10; // checked per kind of place

// How each trusted kind of place is found. "[key=value]" searches by map type;
// plain words search by name. `ok` double-checks every result.
// Charity runs and your own school aren't fixed places, so they aren't searched.
const NOT_A_ROAD = (r) => !['highway', 'place', 'boundary', 'landuse', 'railway', 'waterway', 'natural'].includes(r.category);
const SEARCHES = {
  library: [{ q: '[amenity=library]', ok: (r) => r.type === 'library' }],
  'food-bank': [{ q: 'food bank', ok: (r) => NOT_A_ROAD(r) && /food (bank|pantry)/i.test(r.name) }],
  'animal-shelter': [{ q: '[amenity=animal_shelter]', ok: (r) => r.type === 'animal_shelter' }],
  parks: [{ q: '[leisure=park]', ok: (r) => r.type === 'park' }],
  'senior-center': [{ q: 'senior center', ok: (r) => NOT_A_ROAD(r) && /senior/i.test(r.name) }],
  'youth-club': [
    { q: 'Boys and Girls Club', ok: (r) => NOT_A_ROAD(r) && /boys (&|and) girls club/i.test(r.name) },
    { q: 'YMCA', ok: (r) => NOT_A_ROAD(r) && /\bYMCA\b/i.test(r.name) },
  ],
  garden: [{ q: 'community garden', ok: (r) => NOT_A_ROAD(r) && /community garden/i.test(r.name) }],
  'habitat-restore': [{ q: 'Habitat for Humanity ReStore', ok: (r) => NOT_A_ROAD(r) && /restore/i.test(r.name) }],
  hospital: [{ q: '[amenity=hospital]', ok: (r) => r.type === 'hospital' }],
  'art-music': [{ q: '[amenity=arts_centre]', ok: (r) => r.type === 'arts_centre' }],
};

// The same kinds of places, for Geoapify (category names from its Places API).
const GEO_SEARCHES = {
  library: [{ categories: 'education.library' }],
  'food-bank': [{ categories: 'service.social_facility.food' }, { categories: 'service.social_facility,office.charity,religion', name: 'food pantry', ok: (r) => /food (bank|pantry)/i.test(r.name) }],
  'animal-shelter': [{ categories: 'pet.animal_shelter' }],
  parks: [{ categories: 'leisure.park' }],
  'senior-center': [{ categories: 'activity.community_center,service.social_facility', ok: (r) => /senior/i.test(r.name) }],
  'youth-club': [
    { categories: 'activity,sport,building,education', name: 'Boys & Girls Club', ok: (r) => /boys (&|and) girls club/i.test(r.name) },
    { categories: 'activity,sport,building', name: 'YMCA', ok: (r) => /\bYMCA\b/i.test(r.name) },
  ],
  garden: [{ categories: 'leisure.park.garden,leisure.park', ok: (r) => /community garden/i.test(r.name) }],
  'habitat-restore': [{ categories: 'commercial,building', name: 'ReStore', ok: (r) => /restore/i.test(r.name) }],
  hospital: [{ categories: 'healthcare.hospital' }],
  'art-music': [{ categories: 'entertainment.culture.arts_centre' }],
};

// Optional shared cache (the server plugs in the database; the app has none).
let shared = null;
function setSharedCache(c) {
  shared = c;
}

// Safety: never list book boxes or anything at someone's home.
const NOT_A_HOME = /little free|library box|book ?box|free library|book exchange|blessing box|private|residence|home of/i;

// Real public places first (for example "Austin Public Library - Carver Branch").
const PUBLIC_FIRST = /public library|community library|branch|county library|city of|humane society|food bank|ymca|boys (&|and) girls club|senior (center|centre)|restore/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function cleanLocation(loc) {
  if (!loc || typeof loc !== 'object') return null;
  const label = String(loc.label || '').trim();
  if (loc.kind === 'zip' && /^\d{5}$/.test(label)) return { kind: 'zip', label };
  const m = label.match(/^([A-Za-z .'-]{2,30}),\s*([A-Z]{2})$/);
  if (loc.kind === 'city' && m) return { kind: 'city', label, city: m[1].trim(), state: m[2] };
  return null;
}

async function getJson(url, ms = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    // Browsers don't allow a custom User-Agent, so it's only sent from the server.
    const headers = IS_SERVER ? { 'User-Agent': USER_AGENT, Accept: 'application/json' } : {};
    const res = await fetch(url, { signal: controller.signal, headers });
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return await res.json();
  } catch (e) {
    if (e.name === 'AbortError') throw new Error(`${new URL(url).host} took too long`);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// ZIP or city -> map point.
async function findPoint(loc) {
  if (GEO_KEY) return findPointGeoapify(loc);
  const url =
    loc.kind === 'zip'
      ? `${ZIP_URL}/${loc.label}`
      : `${ZIP_URL}/${loc.state.toLowerCase()}/${encodeURIComponent(loc.city.toLowerCase())}`;
  let data;
  try {
    data = await getJson(url, 10000);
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

async function findPointGeoapify(loc) {
  const params = new URLSearchParams({ format: 'json', limit: '1', filter: 'countrycode:us', apiKey: GEO_KEY });
  if (loc.kind === 'zip') {
    params.set('postcode', loc.label);
    params.set('type', 'postcode');
  } else {
    params.set('city', loc.city);
    params.set('state', loc.state);
    params.set('type', 'city');
  }
  const data = await getJson(`${GEO_URL}/v1/geocode/search?${params.toString()}`, 10000);
  const r = data && data.results && data.results[0];
  if (!r) return null;
  const name = loc.kind === 'zip' ? [r.city || r.county, r.state_code].filter(Boolean).join(', ') || loc.label : loc.label;
  return { lat: Number(r.lat), lon: Number(r.lon), name };
}

// A full street address (sponsor posts) -> the place there, in Nominatim's shape.
async function geocodeAddress(address) {
  if (GEO_KEY) {
    const params = new URLSearchParams({ text: address, format: 'json', limit: '1', filter: 'countrycode:us', apiKey: GEO_KEY });
    const data = await getJson(`${GEO_URL}/v1/geocode/search?${params.toString()}`, 12000);
    const r = data && data.results && data.results[0];
    if (!r || (r.rank && r.rank.confidence != null && r.rank.confidence < 0.5)) return null;
    return {
      lat: r.lat,
      lon: r.lon,
      category: r.category ? String(r.category).split('.')[0] : 'geoapify',
      type: r.category ? String(r.category).split('.').pop() : r.result_type || '',
      name: r.name || '',
      display_name: r.formatted || address,
      address: { city: r.city || '', 'ISO3166-2-lvl4': r.state_code ? `US-${r.state_code}` : '' },
    };
  }
  const params = new URLSearchParams({ q: address, format: 'jsonv2', limit: '1', addressdetails: '1', extratags: '1', namedetails: '1', countrycodes: 'us' });
  const list = await getJson(`${SEARCH_URL}?${params.toString()}`, 12000);
  return Array.isArray(list) && list[0] ? list[0] : null;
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

// "2200 Hancock Drive, Austin, TX 78756"
function addressOf(a = {}) {
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  const town = a.city || a.town || a.village || a.hamlet || a.suburb || '';
  const state = (a['ISO3166-2-lvl4'] || '').replace(/^US-/, '') || a.state || '';
  const stateZip = [state, a.postcode].filter(Boolean).join(' ');
  return [street, town, stateZip].filter(Boolean).join(', ');
}

// A "sign up" link only when the map lists a volunteer page; otherwise the website.
function linksOf(t = {}) {
  const volunteerKey = Object.keys(t).find((k) => /volunteer/i.test(k) && /(website|url)/i.test(k));
  return {
    signUp: volunteerKey ? safeUrl(t[volunteerKey]) : '',
    website: safeUrl(t.website || t['contact:website'] || t.url),
  };
}

function boxAround(point, miles = BOX_MILES) {
  const dLat = miles / 69;
  const dLon = miles / (69 * Math.cos((point.lat * Math.PI) / 180));
  const f = (n) => n.toFixed(4);
  return `${f(point.lon - dLon)},${f(point.lat + dLat)},${f(point.lon + dLon)},${f(point.lat - dLat)}`;
}

async function searchOne(q, box) {
  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    viewbox: box,
    bounded: '1',
    limit: '10',
    addressdetails: '1',
    extratags: '1',
    countrycodes: 'us',
  });
  return getJson(`${SEARCH_URL}?${params.toString()}`);
}

// One Geoapify search, returned in the same shape as a Nominatim result.
async function searchGeoapify(s, point, miles) {
  const dLat = miles / 69;
  const dLon = miles / (69 * Math.cos((point.lat * Math.PI) / 180));
  const rect = [point.lon - dLon, point.lat + dLat, point.lon + dLon, point.lat - dLat].map((n) => n.toFixed(4)).join(',');
  const params = new URLSearchParams({ categories: s.categories, filter: `rect:${rect}`, bias: `proximity:${point.lon},${point.lat}`, limit: '20', apiKey: GEO_KEY });
  if (s.name) params.set('name', s.name);
  const data = await getJson(`${GEO_URL}/v2/places?${params.toString()}`);
  return ((data && data.features) || []).map((f) => {
    const p = f.properties || {};
    const raw = (p.datasource && p.datasource.raw) || {};
    return {
      name: p.name || '',
      lat: p.lat,
      lon: p.lon,
      category: 'geoapify',
      type: '',
      address: { house_number: p.housenumber, road: p.street, city: p.city, 'ISO3166-2-lvl4': p.state_code ? `US-${p.state_code}` : '', postcode: p.postcode },
      extratags: { ...raw, website: p.website || raw.website },
    };
  });
}

const cache = new Map(); // same ZIP/city within a day -> reuse the answer
const DAY = 24 * 60 * 60 * 1000;

// Puts places with a CONFIRMED volunteer page first.
// checks = { website: volunteerPage or '' } from lib/volunteer.js (server only).
// - If a kind of place has confirmed ones, only those are shown (with the link).
// - If none are confirmed, the others are shown, marked "not confirmed".
function applyVolunteerChecks(value, checks) {
  if (!value || value.status !== 'ok') return value;
  const byType = {};
  for (const [type, list] of Object.entries(value.byType)) {
    const withPage = list.map((p) => ({ ...p, volunteerUrl: p.signUp || (p.website && checks && checks[p.website]) || '' }));
    const confirmed = withPage.filter((p) => p.volunteerUrl);
    const shown = (confirmed.length ? confirmed : withPage).slice(0, PER_TYPE);
    byType[type] = shown.map(({ publicPlace, signUp, ...p }) => ({ ...p, confirmed: Boolean(p.volunteerUrl) }));
  }
  return { ...value, byType, checked: Boolean(checks) };
}

function websitesIn(value) {
  if (!value || value.status !== 'ok') return [];
  return [...new Set(Object.values(value.byType).flat().map((p) => p.website).filter(Boolean))];
}

// options.check: a function that checks websites for volunteer pages (server only).
async function findNearby(rawLocation, options = {}) {
  const raw = await searchNearby(rawLocation, options.radius);
  if (raw.status !== 'ok') return raw;
  if (!options.check) return raw; // the app asks the server to check afterwards
  const checks = await options.check(websitesIn(raw)).catch(() => null);
  return applyVolunteerChecks(raw, checks);
}

async function searchNearby(rawLocation, radius) {
  const loc = cleanLocation(rawLocation);
  if (!loc) return { status: 'bad_location' };
  const miles = radiusOf(radius);
  const cacheKey = `${loc.label}|${miles}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < DAY) return hit.value;
  if (shared) {
    const saved = await shared.get(`nearcache:v2:${cacheKey}`).catch(() => null);
    if (saved) {
      cache.set(cacheKey, { at: Date.now(), value: saved });
      return saved;
    }
  }

  const point = await findPoint(loc);
  if (!point) return { status: 'not_found' };
  const box = boxAround(point, miles);

  const byType = {};
  const problems = [];
  let searches = 0;
  for (const [type, list] of Object.entries(GEO_KEY ? GEO_SEARCHES : SEARCHES)) {
    const seen = new Set();
    const found = [];
    for (const s of list) {
      if (searches > 0) await sleep(GEO_KEY ? GEO_PAUSE_MS : PAUSE_MS); // map services limit searches per second
      searches += 1;
      let results;
      try {
        results = GEO_KEY ? await searchGeoapify(s, point, miles) : await searchOne(s.q, box);
      } catch (e) {
        problems.push(e.message);
        continue;
      }
      for (const r of Array.isArray(results) ? results : []) {
        const name = String(r.name || '').trim();
        if (!name || NOT_A_HOME.test(name) || (s.ok && !s.ok({ ...r, name })) || seen.has(name.toLowerCase())) continue;
        const t = r.extratags || {};
        if (['private', 'no'].includes(t.access)) continue;
        seen.add(name.toLowerCase());
        found.push({
          name: name.slice(0, 80),
          address: addressOf(r.address).slice(0, 120),
          miles: Math.round(milesBetween(point, { lat: Number(r.lat), lon: Number(r.lon) }) * 10) / 10,
          lat: Math.round(Number(r.lat) * 100000) / 100000, // for the map view
          lon: Math.round(Number(r.lon) * 100000) / 100000,
          publicPlace: PUBLIC_FIRST.test(name),
          ...linksOf(t),
        });
      }
    }
    // Public places first, then ones with a full street address, then nearest.
    const score = (p) => (p.publicPlace ? 2 : 0) + (/^\d/.test(p.address) ? 1 : 0);
    byType[type] = found.sort((a, b) => score(b) - score(a) || a.miles - b.miles).slice(0, CANDIDATES);
  }

  // If every search failed, report it instead of pretending nothing is nearby.
  if (problems.length === searches) {
    throw new Error(`Map search failed: ${[...new Set(problems)].join('; ')}`);
  }

  const value = { status: 'ok', area: point.name, center: { lat: point.lat, lon: point.lon }, radius: miles, byType, source: GEO_KEY ? 'Powered by Geoapify · © OpenStreetMap contributors' : '© OpenStreetMap contributors' };
  // Only keep a full answer; if some searches failed, try again next time.
  if (problems.length === 0) {
    cache.set(cacheKey, { at: Date.now(), value });
    if (shared) await shared.set(`nearcache:v2:${cacheKey}`, value).catch(() => {});
  }
  return value;
}

module.exports = { findNearby, searchNearby, applyVolunteerChecks, websitesIn, cleanLocation, findPoint, geocodeAddress, getJson, milesBetween, setSharedCache, SEARCH_URL, USER_AGENT };
