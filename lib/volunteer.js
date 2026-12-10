// volunteer.js — checks a place's OWN website for a real volunteer page.
// SERVER ONLY (local helper + Vercel). A place counts as "offers volunteering"
// only when its own website links to a volunteer page (or a known volunteer
// sign-up service). Only links are read from pages; nothing on them is followed
// as an instruction, and only public http(s) websites are visited.

const UA = 'Rally-student-volunteer-app/1.0 (https://github.com/MAGMACH40T1C/Rally.)';
const MAX_BYTES = 400000;
const TIMEOUT_MS = 6000;
const MAX_SITES = 40;

// Well-known volunteer sign-up services many organizations use.
const PLATFORMS = /(^|\.)(volunteermatch\.org|galaxydigital\.com|volgistics\.com|signupgenius\.com|givepulse\.com|volunteerhub\.com|betterimpact\.com|myvolunteerpage\.com|myimpactpage\.com|timecounts\.app|volunteerlocal\.com|bloomerang\.co|idealist\.org|samaritan\.com|golden\.volunteer|handsonconnect\.org)$/i;

const VOLUNTEER_WORDS = /volunteer|voluntario/i;
const SIGNUP_WORDS = /sign ?up|apply|application|register|opportunit|join|get started|teen|youth|student/i;
// On a volunteer page: the link that actually signs you up.
const SIGNUP_ACTION = /sign ?up|apply|application|register|get started|create (an )?account|volunteer portal|volunteer login|start (your|the) application|find (an )?opportunit|view opportunit|browse opportunit|see opportunit/i;
const NOT_SIGNUP = /donat|give|gift|shop|store|newsletter|e-?mail list|subscribe|job|career|employ|staff|intern(ship)?s? (for|program)|board|login to (my )?account|pay|ticket|event registration|class|camp/i;
const NEXT_HOP_WORDS = /get involved|support us|ways to (help|give|support)|how to help|join us|help us|community/i;

// Safety: only visit normal public websites (never local or private network addresses).
function isPublicUrl(u) {
  try {
    const url = new URL(u);
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    const h = url.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) return false;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || h.startsWith('[')) return false; // raw IPs
    return true;
  } catch {
    return false;
  }
}

// "www.library.austintexas.gov" -> "austintexas.gov"
function baseDomain(host) {
  const parts = host.toLowerCase().replace(/^www\./, '').split('.');
  return parts.slice(-2).join('.');
}

async function getPage(url) {
  if (!isPublicUrl(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: 'follow', headers: { 'User-Agent': UA, Accept: 'text/html' } });
    if (!res.ok || !isPublicUrl(res.url || url)) return null;
    if (!/text\/html|xhtml/i.test(res.headers.get('content-type') || 'text/html')) return null;
    const text = (await res.text()).slice(0, MAX_BYTES);
    return { url: res.url || url, html: text };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// All <a href="...">text</a> links on a page, made into full addresses.
function linksOn(page) {
  const out = [];
  const re = /<a\b[^>]*?href\s*=\s*["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(page.html)) && out.length < 1500) {
    const text = m[2].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 120);
    let href;
    try {
      href = new URL(m[1].replace(/&amp;/g, '&'), page.url).toString();
    } catch {
      continue;
    }
    if (isPublicUrl(href)) out.push({ href, text });
  }
  return out;
}

// Only links on the same organization's website, or a known volunteer service.
function trusted(link, siteHost) {
  const h = new URL(link.href).hostname;
  return baseDomain(h) === baseDomain(siteHost) || PLATFORMS.test(h);
}

function bestVolunteerLink(links, siteHost) {
  let best = null;
  let bestScore = 0;
  for (const l of links) {
    if (!trusted(l, siteHost)) continue;
    const path = decodeURIComponent(new URL(l.href).pathname + new URL(l.href).search);
    const inText = VOLUNTEER_WORDS.test(l.text);
    const inPath = VOLUNTEER_WORDS.test(path);
    if (!inText && !inPath) continue;
    if (/volunteer(ed|ing)? (of the (month|year)|spotlight|story|stories)|thank.*volunteer/i.test(l.text)) continue;
    let score = (inText ? 2 : 0) + (inPath ? 2 : 0);
    if (SIGNUP_WORDS.test(l.text) || SIGNUP_WORDS.test(path)) score += 1;
    if (PLATFORMS.test(new URL(l.href).hostname)) score += 1;
    if (score > bestScore) {
      best = l.href;
      bestScore = score;
    }
  }
  return best;
}

// On the volunteer page, the "Apply" / "Sign up" / "Register" link (same website or
// a known volunteer sign-up service). Returns '' if the page itself is the sign-up page.
function signUpLinkOn(page, siteHost) {
  let best = '';
  let bestScore = 0;
  for (const l of linksOn(page)) {
    if (!trusted(l, siteHost) || l.href === page.url) continue;
    const path = decodeURIComponent(new URL(l.href).pathname + new URL(l.href).search);
    const platform = PLATFORMS.test(new URL(l.href).hostname);
    const action = SIGNUP_ACTION.test(l.text) || SIGNUP_ACTION.test(path);
    if (!action && !platform) continue;
    if (NOT_SIGNUP.test(l.text) || NOT_SIGNUP.test(path)) continue;
    let score = (action ? 2 : 0) + (platform ? 2 : 0) + (VOLUNTEER_WORDS.test(l.text) || VOLUNTEER_WORDS.test(path) ? 1 : 0);
    if (score > bestScore) {
      best = l.href;
      bestScore = score;
    }
  }
  return best;
}

// The volunteer page, then its sign-up link if it has one. Returns '' if the
// page doesn't open, so the app never shows a link that doesn't work.
async function toSignUp(volunteerUrl, siteHost) {
  const page = await getPage(volunteerUrl);
  if (!page) return '';
  const signUp = signUpLinkOn(page, siteHost);
  if (signUp && (PLATFORMS.test(new URL(signUp).hostname) || (await getPage(signUp)))) return signUp;
  return page.url;
}

// Returns the volunteer sign-up page address for one website, or '' if none was found.
async function findVolunteerPage(website) {
  const home = await getPage(website);
  if (!home) return '';
  const host = new URL(home.url).hostname;
  const links = linksOn(home);
  const direct = bestVolunteerLink(links, host);
  if (direct) return toSignUp(direct, host);

  // One more step: a "Get involved" or "Support us" page often holds the volunteer link.
  const hop = links.find((l) => trusted(l, host) && NEXT_HOP_WORDS.test(l.text));
  if (!hop) return '';
  const next = await getPage(hop.href);
  const found = next ? bestVolunteerLink(linksOn(next), host) : '';
  return found ? toSignUp(found, host) : '';
}

const cache = new Map(); // website -> { at, page }
const DAY = 24 * 60 * 60 * 1000;

// websites: list of addresses. Returns { [website]: volunteerPage or '' }.
async function checkVolunteerPages(websites) {
  const unique = [...new Set((websites || []).filter((w) => typeof w === 'string' && isPublicUrl(w)))].slice(0, MAX_SITES);
  const result = {};
  const queue = unique.filter((w) => {
    const hit = cache.get(w);
    if (hit && Date.now() - hit.at < DAY) {
      result[w] = hit.page;
      return false;
    }
    return true;
  });
  // Check up to 6 websites at a time.
  async function worker() {
    while (queue.length) {
      const w = queue.shift();
      const page = await findVolunteerPage(w).catch(() => '');
      cache.set(w, { at: Date.now(), page });
      result[w] = page;
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return result;
}

module.exports = { checkVolunteerPages, isPublicUrl, _test: { bestVolunteerLink, linksOn, findVolunteerPage, signUpLinkOn } };
