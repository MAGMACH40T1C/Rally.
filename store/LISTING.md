# Rally — App Store and Google Play listing

Copy each part into App Store Connect (Apple) and the Google Play Console. Character limits are in brackets; every text here fits.

Links (replace YOUR-SITE with your Vercel address, e.g. rally-xyz.vercel.app):
- Privacy policy: https://YOUR-SITE/privacy
- Terms of use: https://YOUR-SITE/terms
- Support: https://YOUR-SITE/support (support email: seanlicat910@gmail.com)

---

## Apple App Store

**App name** [30]: Rally: Volunteer Hours

**Subtitle** [30]: Find places. Track your hours.

**Promotional text** [170]:
Find safe places to volunteer near you, scan your signed hours sheet, and level up with badges, gold tags and 20 levels of profile frames.

**Description** [4000]:

Rally helps students and adults find safe places to volunteer near them, track their volunteer hours, and show their impact.

Track your hours. Build your profile. Share your impact.

FIND PLACES TO HELP
• See trusted volunteer places near your ZIP code or city: libraries, food banks, animal shelters, parks, senior centers, hospitals and more
• Get volunteer posts from verified organizations, made for your age
• Filter by date: today, this weekend, or any day you pick
• Answer 5 quick questions and get volunteer ideas picked for you

TRACK YOUR HOURS
• Scan your filled-out, signed hours sheet, or have the organization confirm your hours
• Watch your hours add up in your hours tracker
• Save volunteer days and get reminders

LEVEL UP
• 20 levels, from your first hour to 1,000 hours
• Profile frames that get fancier as you level up: bronze, silver, gold, gems, diamonds, crowns and more
• Earn achievements and gold tags like “Super Rally”
• Get star ratings from organizations, and share a link to your profile

FOR ORGANIZATIONS
• Post volunteer opportunities with dates, ages and hours
• Confirm volunteers’ hours and rate how they did
• Every organization is verified, and every post is checked for safety

SAFE BY DESIGN
• Nicknames only. Rally never asks for your real name, address, school or phone number
• Your ZIP code or city stays on your phone
• No chats or messages between users
• Kids under 13 need a parent’s or guardian’s permission
• Pictures, bios and posts are checked for safety, and anyone can report a sponsor
• Delete your account any time

Make it yours with six color schemes, English or Spanish, and a search radius from 3 to 20 miles.

Rally was made by a student for the Presidential Service and Impact (SI) Challenge.

Questions? seanlicat910@gmail.com

**Keywords** [100]: volunteer,community service,service hours,ssl,nonprofit,teens,students,charity,tracker,badges

**Category**: Education (second category: Lifestyle)

**Age rating questions**: answer “None” for violence, mature themes and gambling. For “unrestricted web access” answer No. “User-generated content”: Yes (profiles and organization posts are checked and can be reported). This usually gives 4+ or 9+; Apple decides from your answers.

**App Privacy (“nutrition label”)** — what to tick in App Store Connect:
- Data used to track you: **None**.
- Data linked to you: **User content** (photos: profile picture; other: bio, hours entries), **Identifiers** (user ID: the random account code), **Contact info** (email address, only if you save your account — stored scrambled), **Usage data** (none), **Location**: **Coarse location** — only if you count the ZIP/city sent for searches; it is not stored with the account, so you can answer “not collected” and explain in review notes.
- Purposes: App functionality only. No advertising, no analytics.

**Screenshots**: `store/screenshots/iphone-6.7/01.png` … `06.png` (1290 × 2796, for the 6.7-inch iPhone size; Apple uses them for other iPhone sizes too). iPad screenshots aren’t needed because Rally is set to iPhone only (`supportsTablet: false`).

**Notes for the App Review team** (App Review Information):
Rally is a volunteer finder and hours tracker for students (11+) and adults. Kids under 13 need a parent’s approval by email before they can add any personal content. Organizations must verify with an email at their own website (or a manual review) before posting, and posts are checked by an AI safety filter. To test as a volunteer: pick Student, age 15–17, any nickname, ZIP 10001. To test as a sponsor, contact seanlicat910@gmail.com for a verified demo account.

---

## Google Play

**App name** [30]: Rally: Volunteer Hours

**Short description** [80]: Find safe places to volunteer, track your hours, and level up with badges.

**Full description** [4000]: use the same text as the Apple description above.

**App icon**: `store/play-icon-512.png` (512 × 512)

**Feature graphic**: `store/feature-graphic-1024x500.png` (1024 × 500)

**Phone screenshots**: `store/screenshots/android-phone/01.png` … `06.png` (1080 × 1920)

**Category**: Education. **Tags**: Volunteering, Community, Education.

**Contact details**: email seanlicat910@gmail.com, website https://YOUR-SITE, privacy policy https://YOUR-SITE/privacy

**Target audience and content**: Rally is used by ages 11 and up, so pick the age groups **Under 13** (because of the 11–12 option), **13–15**, **16–17** and **18 and over**. Because children under 13 are included, Google’s **Families policy** applies: a privacy policy (done), parent permission for under-13s (done), no ads (Rally has none), and honest answers in the Data safety form. (For an easier first launch, you could make Rally 13+ by removing the 11–12 option; then only pick 13–15, 16–17 and 18+.)

**Data safety form**:
- Data collected: **Personal info → Email address** (optional, for signing in on a new device; stored scrambled), **Photos** (profile picture), **App activity → Other user-generated content** (bio, hours, ratings), **App info → Other** (random account ID).
- Data shared with third parties: **No** (OpenAI, maps and email services process data only to run the app — these count as “service providers”, not sharing).
- Data is encrypted in transit: **Yes**.
- Users can ask for data to be deleted: **Yes** (Settings → Delete my account, or email).

**Content rating (IARC questionnaire)**: no violence, no sexual content, no gambling, no drugs. Users can interact? **No chats**, but answer **Yes** to “shares user-generated content” (profiles, posts), with reporting and moderation.

---

## Before you submit

1. Pick the app’s ID in `app.json`: add `"ios": { "bundleIdentifier": "com.yourname.rally" }` and `"android": { "package": "com.yourname.rally" }` (lowercase, no spaces). It can’t be changed after publishing.
2. Connect Upstash, add `SMTP_USER` / `SMTP_PASS` and `GEOAPIFY_API_KEY` in Vercel (see NOTES.md).
3. Have an adult read the privacy policy and terms.
4. Apple needs a paid Apple Developer account ($99/year) and Google Play a one-time $25 account. Developers under 18 usually need a parent or guardian to sign up for them.
5. Build with EAS (`eas build`), then submit (`eas submit`).
