# Notes

- After each save point, push it to GitHub.

## Settings
- Expo SDK: 58 (matches Expo Go from the app store). Only change this if Expo Go on the phone changes.
- AI model: gpt-5.6-luna
- The AI connects through getKey() (`ai/getKey.js`), which gets the OpenAI key from MindDo. On your computer, KEYGEN_URL and KEYGEN_TOKEN live only in `.env`, which is in `.gitignore`. Online, they live in Vercel's Environment Variables.

## How to run it
**Easy way (Windows):** double-click **Start Rallybat** in the Rally folder. It installs Node.js LTS just for you if it's missing (no admin password), installs packages the first time, opens the AI helper and Expo in two windows, and opens a QR code page (also saved as `rally-qr.png`). Keep both windows open.

**In a web browser (no Expo Go):** double-click **Start Rally (Web).bat**. It starts the AI helper and opens Rally at http://localhost:8082. Keep both windows open. Great for screen-recording the video.

**By hand:** you need two windows open on your computer, both inside the Rally folder.
1. **AI helper:** `npm run helper` — leave it open. It says if your key was found.
2. **Expo:** `npx expo start` — scan the QR code with Expo Go on your phone.
- Phone and computer must be on the same Wi-Fi. The app finds the helper at your computer's Wi-Fi address, port 3001.
- If you start Expo with `--tunnel`, the phone can't reach the helper. Use the normal `npx expo start` on the same Wi-Fi instead.
- First time on a new computer: run `npm install`, then `npx expo install --fix` and `npx expo-doctor`.

## Putting it online with Vercel
How it works online: Vercel builds the website with `npx expo export -p web`, serves the `dist` folder, and sends every page to the app (settings are in `vercel.json`). The web app asks the AI through the Vercel function `api/match.js`. That function gets the OpenAI key from `getKey()` (in `ai/getKey.js`), which asks your key service at `KEYGEN_URL` using `KEYGEN_TOKEN`. The token and the key are never in the app, in the code, or on GitHub.
1. Go to vercel.com and sign in with GitHub.
2. Click **Add New → Project**, pick the **Rally** repository, and click **Import**.
3. Leave Framework Preset as **Other**. Vercel reads the build settings from `vercel.json`.
4. Open **Environment Variables** and add two: `KEYGEN_URL` (your key service's address) and `KEYGEN_TOKEN` (its token).
5. Click **Deploy**. Every new push to GitHub updates the website by itself.
- `getKey()` sends a POST to `KEYGEN_URL` + `/api/lookup-key` with `KEYGEN_TOKEN` as the bearer token, and gets back `{ apiKey, expiresAt }`. It reuses the same apiKey until expiresAt, and asks for a new one if OpenAI turns it down.
- If MindDo replies with an error, Rally shows `error.message` on screen, writes `error.fix` to the log (the helper window and helper-status.txt on your computer, or Vercel → Logs online), and tries only once.
- If you change the token later, update it in Vercel → Settings → Environment Variables, then redeploy.
- Tip: set a monthly spending limit on platform.openai.com, because anyone with the link can use the AI. The function allows at most 8 requests a minute from the same address.

## How the AI is reached
- Expo Go → the local AI helper on your computer (`npm run helper`), which connects through getKey() with KEYGEN_URL and KEYGEN_TOKEN from `.env`.
- Web on your own computer (localhost) → the local AI helper too.
- Web online (Vercel) → `api/match.js`, with the key from `getKey()`.
- All three use the same code in `ai/rallyAI.js` and the same trusted list in `src/data/places.json`.

## What's done (Version 1)
1. AI matches: fill in the checklist, tap "Find my matches", and the AI picks trusted places for you, starting with "Nice choices!".
2. Browse a list of trusted volunteer places.
3. Read a description, minimum age, and how to start for each place.
4. Safety tips for volunteering with adults.
5. Safe AI answers: the AI only picks from Rally's trusted list, the app throws away anything else, and places are filtered by age.
- Safety: no names (nickname only, no numbers), no addresses (general location only, never sent to the AI), chats aren't saved, no public profiles. Only checklist answers, nickname and general location are saved on the device.

## Start screens (added)
- Cover screen: tap anywhere (or the button) to start.
- Two questions: "What do you want to be called?" (nickname only: one word, no numbers) and "What is your general location?" (a 5-digit ZIP code or City, State only; anything that looks like a street address is refused).
- The nickname and location are saved only on the device. The location is never sent to the AI; it's only used to find real places on a free map. It's only used on screen: home, Browse, place pages, results and safety tips say "near <your area>". Change both with "Change" on the home screen.
- Removed the "Why Rally is different" box and other explainer text.

## Real places near you (added)
- The app shows REAL places near the student's ZIP code or city: name, address, distance, and a link.
- How: the server part (`lib/nearby.js`, used by the local helper and the Vercel function `api/nearby.js`) turns the ZIP or "City, ST" into a map point with Zippopotam.us, then searches OpenStreetMap's Nominatim place search within about 10 miles for Rally's trusted kinds of places. Both are free and need no keys or Vercel settings.
- Nominatim allows one search per second, so the ~11 searches run one after another (about 12 seconds, while "Searching for places nearby..." shows). A full answer is reused for a day.
- Switched from the Overpass API on 2026-12-02: all Overpass servers failed or timed out in a live check, while Nominatim answered quickly with full addresses.
- The AI is NOT used for places, so it can't make up addresses. The location is never sent to the AI.
- Links: "Sign up to volunteer" only when the map lists a volunteer page; otherwise "Website". Only http/https links are allowed. Many places on the map have no website or full address, so the app says so.
- Safety: only the ZIP or city leaves the device (to the map services), private places and book boxes at people's homes ("Little Free Library", "Library Box") are hidden, public places are listed first, and every list says to check with the place and a trusted adult first. Charity runs and school clubs aren't fixed places, so they show advice instead.
- Backup: if the server part can't get places (the free map servers sometimes refuse busy cloud servers like Vercel's), the app asks the map services directly from the device. Only the ZIP or a map point is sent, never a name or address. When the server fails, the reason is written to Vercel → Logs ("Nearby search problem").
- Volunteer check (`lib/volunteer.js`, server only): for each place with a website, the server opens the place's OWN website and looks for a link to a volunteer page (on the same website, or a known volunteer sign-up service like Galaxy Digital or VolunteerMatch). If there's none on the homepage, it checks one "Get involved"/"Support us" page. Answers are reused for a day.
- Order: for each kind of place, places with a confirmed volunteer page are shown FIRST and ONLY those, with a "Volunteer sign-up page" button. If none are confirmed, the other real places are shown, marked "Volunteering not confirmed".
- When the app searched from the device (backup), it asks the server to check the websites through `api/volunteer-check.js` (or the helper's /volunteer-check), because browsers can't read other websites.
- Safety: the checker only visits normal public http(s) websites (never local or private network addresses), only reads links, and only trusts volunteer links on the place's own website or a known volunteer service.
- Map data © OpenStreetMap contributors (shown in the app).

## App look and feel (added)
- Bottom tab bar (Version 1): Home, Match, Places, Safety. (Version 2 gives each kind of person their own tabs — see below.) Each tab remembers its own screens; tapping the tab you're on goes back to its first screen. Buttons like "Start matching" open that tab's first screen.
- Home: greeting, "Start matching" card, and "Near you" (real nearby places, confirmed volunteer pages first).
- App icon (white "R." with an orange dot on purple), Android adaptive icon, splash screen and favicon in `assets/`.
- Smooth screen changes (slide forward/back, fade between tabs), buttons that shrink a little when pressed, a gentle vibration on phones (`expo-haptics`, in `src/feel.js`), and spinners while loading.
- Android back button: back within the tab, then back to Home.

## Community features (added)
- **Age filter (Places tab):** chips for All ages / 11–12 / 13–14 / 15–17. Shows only kinds of places whose minimum age (with a trusted adult) fits. Starts on the age from your checklist.
- **Real place screen:** tap any real place to rate it, Save, Share, Add day (reminders) or Report.
- **Save (♥):** saved on this device only. Saved tab lists saved places and volunteer days.
- **Share:** shares only the place's name, address and its own link (never your nickname or location). Phones use the share sheet; on a computer it copies the message.
- **Reminders:** "Add day" for a volunteer day you signed up for. Phones get notifications the day before (6 PM) and 1 hour before (local notifications work in Expo Go). Everywhere: "Add to Google Calendar"; on the web also an .ics file for Apple/Outlook with 2 reminders. Home shows your next volunteer day.
- **Report:** reasons + optional note (no phone numbers, emails, links or addresses). The place is hidden for you right away, and for everyone once 2 different people report it. Read reports with `npm run reports`.
- **Star ratings (shared):** tap 1–5 stars; Rally says "Thanks for rating!". Everyone sees the average and how many people rated. People who don't rate aren't counted (not as 0). One rating per person per place; no comments and no names. Each device can send 15 things per hour.

### Turning on ratings and reports for the live site (one time)
Shared ratings and reports need a database. On your computer they're saved in `community-data.json` (not uploaded to GitHub).
1. Vercel → your Rally project → **Storage** → **Create Database** → **Upstash** → **Redis** (free plan) → Create.
2. Connect it to the Rally project (all environments). Vercel adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` by itself.
3. Deployments → … → **Redeploy**.
Until then, the live site says "Ratings and reports aren't switched on yet". Save, share, reminders and the age filter work without it.

## Look (updated)
- Slogan (old): "Find your crew. Change your community." — replaced in Version 2.
- Colors: deep teal #0E6B68 (main), navy text #0F1B2D on light gray #F4F6F8, amber stars #F2A93B, rust #B5471B for warnings/reports. All colors live in `src/ui.js` (C).
- Icons: Ionicons from `@expo/vector-icons` instead of emojis (tab bar, buttons, places, safety tips). Icons for each kind of place: KIND_ICONS in `src/ui.js`.
- App icon: white "R." with an amber dot on teal.

## Sign-up links (updated)
- The only link Rally shows is a volunteer sign-up page — never just a homepage. Places with none say so ("couldn't find a volunteer sign-up page") instead of linking.
- `lib/volunteer.js` finds the place's volunteer page, then follows it to the actual "Apply" / "Sign up" / "Register" page when there is one (same website or a known volunteer sign-up service), skipping Donate, Jobs, Newsletter and similar links. If the page doesn't open, no link is shown.
- Sharing and calendar events also use only the sign-up link.

## Version 2: accounts, sponsors, hours and levels (added 2026-12-10)
**Three kinds of people.** The first page now asks "I am a..." Student / Adult / Sponsor (students also pick 11–12, 13–14 or 15–17), plus nickname and ZIP or City, ST. Each kind gets its own bottom tabs:
- Student: Home, Match, Places, Inbox, Profile (Saved and Safety tips are in Profile). Sees places and sponsor posts for ages up to 17 that fit their age group.
- Adult: Home, Places, Saved, Inbox, Profile. Sees sponsor posts that allow 18+, and every kind of trusted place (no age filter).
- Sponsor: My posts, Post, Volunteers, Inbox, Profile.
Change it later in Settings → Switch account type.

**Sponsor posts** (`lib/accounts.js` → createPost). Sponsors fill in: name, organization, what volunteers do, category, address, age range (11–99, 99 = "and older"), hours range (0.5–12), date (next 60 days in the app, up to a year on the server), time, number of volunteers, what to bring, and "an adult supervisor will be on site" (required if under-18s can come). Before posting:
1. Word rules: no phone numbers, emails, links, social media or "contact me" in the text.
2. The address must be found on the map (Nominatim). Not found → "check the address" (no ban). A home (house/apartment) → refused (no ban).
3. Danger check: the map's label for the place (bars, clubs, casinos, liquor/vape/weapon shops, shooting ranges, industrial/construction/military sites, ruins…), then OpenAI's safety check on the text, then the AI (model from this file) decides if the place or activity is dangerous for the ages listed.
4. Dangerous → the post is thrown away, the sponsor is banned for 14 days, their other posts are hidden, an Inbox message is sent, and the app shows "You were banned for 2 weeks for falsely using the app." with the reason and days left.
5. Safe → posted for everyone in the age range within their search radius. If the AI can't be reached, nothing is posted ("try again").
People can report a post; 2 reports hide it.

**Profiles.** Public: nickname, picture, level (and level frame), tag, bio (500 characters) and rating (unless hidden). Never the ZIP, city or age. Bios pass word rules + OpenAI's safety check. Profile pictures: a warning pops up first ("should NOT be you or any real person… pets, drawings, nature, things you like"); the picture is shrunk to 256 px on the device, then OpenAI's picture safety check and an AI "is this a real person?" check run. 12 built-in pictures are there too.

**Hours tracker.** Hours only count two ways:
- Scan a filled-out, signed SSL/hours sheet (camera or photos). The AI checks it's a real hours sheet, filled in and signed, and reads the hours. The picture is NOT kept. The same sheet can't be used twice (same picture, or same organization + date + hours). Hours are capped to the place's range (sponsor posts: their range; trusted kinds: `hoursMin`/`hoursMax` in places.json, "Other": 4).
- The sponsor confirms hours (within the post's range) on or after the event day.

**Levels and frames** (`lib/progress.js`). Level 1 = 0 h (no frame), 2 = 5 h bronze, 3 = 10 h silver, 4 = 20 h gold, then 35, 50, 75, 100, 130, 165, 200, 250, 300, 375, 450, 550, 650, 775, 900 and Level 20 = 1000 h. Frames get fancier: double rings, stars, rose gold, platinum, emerald, sapphire, ruby, gems, glows, a crown, diamonds, spinning prism rings, an orbiting star (Cosmic) and a golden laurel (Legendary). The level shows next to the name for everyone.

**Achievements** give tags and some give special frames: First Steps (1 h), Helping Hand (10 h), Community Champ (25 h, Sunburst frame), Super Rally (50 h, Rally Flame frame), Century Club (100 h, Century frame), Hometown Hero (250 h), Rally Legend (500 h, Legend frame), Explorer (3 places), Variety Pack (3 kinds), Paper Trail (5 sheets), Five-Star Volunteer (a 5-star rating, Starlight frame), Trusted Helper (3 sponsor confirmations). Pick your tag and frame in Profile → Frames & tags.

**Tags and frames lists (updated).** On the Profile, Tags and Profile frames are folded up (just a short summary). "Show all tags" / "Hide tags" and "Show how to get every frame" / "Hide frames" open and close the full lists. The frames list shows all 20 level frames ("Volunteer N hours in total to reach Level L") and the 5 special frames ("Earn the … achievement"). Tags list shows every tag: unlocked ones in gold, locked ones grey with "How to get it". Frames & tags lists them all too; tap an unlocked one to show it. Your tag shows in gold under your name on your profile, on Home, on your public profile and on the sponsor's Volunteers list.

**Mutual ratings.** Sponsors rate each volunteer 1–5 stars (once per post). It goes to the volunteer's Inbox and their overall rating. Volunteers can rate the event back after their hours are added; that goes to the sponsor's rating. Settings → Hide my rating makes it private.

**Inbox.** Only messages from Rally (welcome, sign-ups, hours added, ratings, level-ups, achievements, bans). No messages between people. The tab shows a red number for new messages.

**Settings** (Profile → gear). Color scheme: Sunset (red, orange, yellow — default), Teal, Ocean, Grape, Forest, Midnight (dark). Language: English / Español (the app's screens and the AI's match answers; `src/data/es.js`). Search radius: 3, 5, 8, 10, 15 or 20 miles (places and sponsor posts). Reduce motion, Vibration, Reminders, Hide my rating, Nickname & area, Switch account type, Delete my account. Settings are saved on the device only.

**Look.** New slogan "Track your hours. Build your profile. Share your impact." (cover and Home). Red → orange → yellow gradients, new Sunset app icon, springy screen changes, items that fade in one after another, counting-up hours, pull-to-refresh.

**Where it's saved.** Accounts, posts, sign-ups, hours, inbox and bans are in the same database as ratings (Upstash online, `community-data.json` on your computer). A person is only known by a random code made on their device. The online part is `api/account.js`; the computer helper answers `/account`. **Accounts need Upstash connected in Vercel** (steps above) — until then the live site says accounts aren't turned on yet.

**Tested** (with stand-ins for OpenAI, MindDo and the maps, since the build computer can't reach them): all three roles end to end in a browser (34 checks: tabs, posting, home address refused, dangerous post → 2-week ban that stays after reopening, sign-up, picture warning + upload, bio rules, sheet scan + reuse blocked, sponsor confirm + 5 stars → Inbox, Level 2, mutual rating, hidden rating, colors, Spanish), plus server tests for every rule. Web and Android builds work.

## Version 3: ready for the app stores (added 2026-12-12)
**Privacy policy, terms, support.** The text lives in `src/data/legal.js` (the app shows it in Settings → Help: Help & support, Privacy policy, Terms of use, and on the first page). `npm run legal` turns it into web pages: `public/privacy.html`, `public/terms.html`, `public/support.html`. Online they are at `https://YOUR-SITE/privacy`, `/terms` and `/support` — paste these links into the App Store and Google Play. Support email: seanlicat910@gmail.com. (The policy was written to match exactly what Rally does, but it isn't legal advice: have a parent, teacher or lawyer read it before publishing.)

**Under 13 (COPPA).** Picking Student + 11–12 asks for a parent's or guardian's email. Rally emails them a link (`/api/consent?t=…`) to a page that explains what Rally keeps, with "I approve" and "Don't approve (delete the account)" buttons. Until a parent approves, the kid can browse places, matches and posts, and pick a built-in picture, but can't upload a picture, write a bio, scan hours sheets, sign up or rate. The app shows "Waiting for a parent's permission" with Send again / Change email. The parent's email is kept only until they answer (up to 14 days); after approving, only a scrambled version is kept so it can be used to sign in on a new device.

**Sponsor verification.** New sponsors can't post until their organization is verified (Profile or Settings → Verify my organization):
- Work email: an email at the organization's own website (Gmail, Yahoo, Outlook… are refused; Rally checks the website exists) → 6-digit code → verified.
- Manual review: organization name, website, a public phone/email and a description go to the support email with a "Review this sponsor" link (`/api/admin?t=…`) where you press Approve or Deny.
Posts show "Verified organization · domain". Old posts from before verification are hidden.

**Report a sponsor.** On a post: "Report this sponsor" → reason (unsafe, fake, asked for personal info, rude, other) + optional note (personal info blocked). Each report emails support with a review link (Ban for 2 weeks / Remove verification / It's fine). After 3 different people report a sponsor, their posts are hidden and they can't post until you review.

**Save my account / Sign in.** Profile → Save my account: email → code. Rally keeps only a scrambled version (hash) of the email plus a hidden one like "s***@gmail.com". On a new phone: first page → "Already have an account? Sign in" → email → code → the old account (hours, levels, badges) comes back; then type the ZIP/city again (it never leaves the device). One email = one account. Deleting the account removes the email link.

**Help & support.** Settings → Help & support: email button, a message form (goes to the support email; optional reply email), help topics, privacy policy and terms.

**Emails: what you need to set up.** Rally sends emails through a Gmail account:
1. Use a Gmail for Rally (it can be the support Gmail). Turn on 2-Step Verification (Google Account → Security).
2. Google Account → Security → App passwords → make one called "Rally". Copy the 16-letter password.
3. Vercel → rally → Settings → Environment Variables: add `SMTP_USER` = the Gmail address and `SMTP_PASS` = the app password. Redeploy. On your computer, add the same two lines to `.env`.
Never paste them in a chat or put them on GitHub. Without these, emails online say "Rally's email isn't set up yet" (11–12 sign-ups, saving accounts and sponsor verification need it). On your computer without them, emails are written to `email-outbox.txt` so you can test codes and links.
Optional: `PUBLIC_URL` (like https://rally.vercel.app) if links in emails should use a different address; `SUPPORT_EMAIL` to change where reports go.

**Maps for lots of users.** Nominatim's free service only allows light use. Make a free Geoapify account (geoapify.com → API key; free plan 3,000 searches a day) and add `GEOAPIFY_API_KEY` in Vercel (and `.env`). Then the server uses Geoapify for nearby places, ZIP/city lookups and checking sponsor addresses. Without it, it still uses Nominatim. Either way, answers are kept in the database for a day per ZIP/city, so each area is searched at most once a day for everyone.

**Tested** with stand-ins: 50 server checks (verification, manual review, bans, sign-in on a new device, parent permission allow/deny, reports and hiding, support, deleting) + 3 Geoapify checks + 28 browser checks (privacy/terms/support pages, terms from the first page, sponsor must verify, Gmail refused, work-email code, post, 11–12 parent email + waiting + parent approves on the web page, report a sponsor, save account, support message, sign in on a new device). Web and Android builds work. The real Gmail sending and Geoapify haven't been tried yet (the build computer can't reach them).

## Name and icon update (2026-12-12)
- The app is now called **Rally** (no dot) everywhere: app name, screens, emails, web pages, privacy policy and terms. (The GitHub repo is still named "Rally." — renaming it would change its link, so it was left alone.)
- The app icon is a white "R" on the color-scheme gradient (no dot). Inside the app, the icon (cover, Home, Settings) is drawn in the current colors, so it changes when you pick a new color scheme. Settings → Color scheme shows each scheme with its matching icon. On the website, the browser tab icon changes too.
- The phone's home-screen icon stays Sunset: Expo Go can't change it. A store version could offer matching icons with an "alternate app icons" plugin (and iPhones show a small pop-up when the icon changes).

## Agree before starting (2026-12-12)
Like other apps, the very first screen (before the cover) is **"Before you start"**: six short points about privacy and safety, then the full Privacy policy and Terms of use to read inside the app. You must scroll to the end of both, tick "I have read and agree… (if I'm under 18, I've read them with a parent or guardian)", and tap **Agree and continue**. "Decline" shows "You need to agree to use Rally" (with Read them again / email support). The agreed version is saved on the device and sent to the server when the account is set up (termsVersion + time). When the policy or terms change, change `POLICY_VERSION` in `src/data/legal.js` and everyone is asked to agree again. Settings → Privacy policy shows the date you agreed to.

## Polish for launch (2026-12-12)
- **Start over** on the Match checklist clears your answers (keeps nickname and age).
- **Sponsor posts by date** (Places): All dates / Today / This weekend / Next 7 days, plus a 3-week day strip (a dot means a post that day).
- **Friendlier empty screens**: "No posts near you yet" with a "Try a bigger radius" button (opens Settings), friendly cards on Home and Saved, "Nothing this weekend" with "Show all dates".
- **3-screen tour** the first time (after agreeing): Find your place to help → Track hours. Level up. → Safe by design. Skip anytime. Settings → Help → Show the tour again.
- **Accessibility**: decorative icons are hidden from screen readers, every button has a name (tabs say "Inbox, 2 new"), and text grows with the phone's text-size setting (tab labels stay readable).
- **Offline**: a "You're offline" strip at the top, "You're offline. Check your Wi-Fi…" instead of errors, and "Back online" (everything refreshes) when the internet comes back. Uses @react-native-community/netinfo 12.0.1.
- **Share my profile** (Profile → Share my profile): makes a web link `https://YOUR-SITE/p/abc123` showing nickname, picture, level, frame, tag, badges, bio and rating (unless hidden) — never hours, age, ZIP or city. Turn it off any time (the old link stops working). Not for ages 11–12.
- **App Store / Google Play**: `store/LISTING.md` has the name, subtitle, description, keywords, privacy answers and review notes. Screenshots: `store/screenshots/iphone-6.7/` (1290×2796) and `store/screenshots/android-phone/` (1080×1920), plus `store/feature-graphic-1024x500.png` and `store/play-icon-512.png`. The app is now iPhone-only on Apple (`supportsTablet: false`), so no iPad screenshots are needed.

## Hours PDF, map, calendar, push (2026-12-12)
- **Hours report for a counselor** (Profile → Hours tracker → "Export for my counselor (PDF)"): pick This school year / Last 12 months / All time, optionally type your real name and school (they stay on the phone, only printed on the PDF). The PDF has totals, every entry (date, place, kind, hours) and how it was checked: "Confirmed by organization · verified domain" or "Signed hours sheet · checked by Rally", plus a counselor signature line. It also has a check link `https://YOUR-SITE/r/<code>`: Rally keeps a copy of the report (nickname + hours, about 13 months) so a counselor can see the numbers weren't changed. Phones: the PDF opens the share sheet (email, Files, print). Website: the print window opens (choose "Save as PDF").
- **Map view** (Places → Map): trusted places (orange pins) and sponsor posts (green star pins) around your area; tap a pin → name, date, spots left → Open. Leaflet is built into the app (`src/vendor/leaflet.js`, made by `npm run leaflet`); map pictures come from OpenStreetMap. For a big launch set `EXPO_PUBLIC_MAP_TILES` to a tile service made for apps (e.g. Geoapify's tile URL with your key).
- **Calendar view** (Places → Calendar): a month with dots on days that have events; tap a day to see its events with "N left" / "Full".
- **Push notifications** (Settings → Push notifications): "Hours, ratings and messages" sends every Inbox message to the phone too (hours confirmed, ratings, sign-ups, level-ups, achievements). "New posts near me" sends new sponsor posts in your age range within your radius. Rally keeps only a rough area (rounded to about 7 miles), never the ZIP/city. Not for kids waiting for a parent's OK. Uses Expo's free push service (`exp.host`; optional `EXPO_ACCESS_TOKEN` in Vercel). **They need the app's EAS project id**: run `eas init` once (it adds `extra.eas.projectId` to app.json); push works in the store version / development builds, not in Expo Go on Android, and not on the website (Settings explains this).
- The privacy policy now mentions push codes, the rough area, hours reports and profile links, so `POLICY_VERSION` is `2026-12-12b` (everyone is asked to agree again).

## Tags on places (2026-12-16)
Instead of comments (too much freedom), people who already rated a trusted place with stars can pick up to 5 tags from a fixed list (no typing): Great, Fun, Friendly people, Well organized, Good for first-timers, Learned a lot, Felt safe, Boring, Disorganized, Too crowded, Too hard, Bad (`lib/tags.js`). They can change their tags any time (old ones are replaced, never counted twice). Everyone sees "What volunteers say": each tag with the % of people who picked it (top 3 also show under the stars). Only volunteers tag places — sponsors don't tag anyone (not mutual). Server: `tags` action in `lib/community.js` (needs the person's rating first; stored per device; counts in the database).

## Tutorial (2026-12-16)
A step-by-step tutorial that explains each part of Rally (`src/screens/TutorialScreen.js`). Order on first launch: Terms + Privacy Policy → tutorial → short 3-screen tour → cover/setup. The tutorial opens full-screen right after agreeing; if the person hasn't set up yet they pick Student / Adult / Organization at the top to see the right steps. It has "Skip tutorial" at the top right of the topic list and under the Next button. After Finish or Skip it never opens by itself again (saved as `rally.tutorial.v1`); it's always in Settings → Tutorial (no Skip there, just Back). It starts with a list of topics (tap one, or start from the beginning); each step has what the feature is and numbered "How to use it" steps. The "?" button in the top right opens a "How to get there" page that says which buttons to tap to reach that feature (each step's `where` list). Students get 10 steps, adults 9 (no Match), sponsors 6. All text has Spanish versions. The short 3-screen welcome tour is still there too.

## What's next
- Connect Upstash in Vercel so accounts work on the live site (steps above).
- Add SMTP_USER + SMTP_PASS (Gmail app password) and GEOAPIFY_API_KEY in Vercel (Version 3 steps).
- Have an adult read the privacy policy and terms before publishing.
- Try the AI checks with real pictures (hours sheets, profile pictures) and real sponsor posts.
- Test with real students and fix anything confusing.

## Maybe Later
- The user can view the location of volunteer sites on a map.
- The user can check the schedule and availability of each opportunity.
- The user can search for volunteer opportunities by date or timeframe.
- The user can easily reset their preferences for finding new opportunities.
