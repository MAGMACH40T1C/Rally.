// legal.js — Rally's privacy policy, terms and support info.
// Used by the app (Settings → Privacy policy / Terms / Help & support) AND by
// tools/make-legal-pages.js, which turns it into public/privacy.html,
// public/terms.html and public/support.html for the website and app stores.
// After changing this file, run:  npm run legal
//
// Note: this was written to match exactly what Rally does. It is not legal
// advice — have a parent, teacher or lawyer read it before publishing.

const SUPPORT_EMAIL = 'seanlicat910@gmail.com';
const UPDATED = 'December 12, 2026';
// Change this when the privacy policy or terms change: everyone is asked to agree again.
const POLICY_VERSION = '2026-12-12b';

const PRIVACY = {
  title: 'Privacy policy',
  updated: UPDATED,
  intro:
    'Rally is a student-made app (built for the Presidential SI Challenge) that helps students and adults find safe places to volunteer, track their volunteer hours and share their impact. We collect as little as possible. This policy explains what Rally keeps, why, and how to delete it.',
  sections: [
    {
      h: 'The short version',
      items: [
        'You use a nickname. Rally never asks for your real name, home address, school or phone number.',
        'Your ZIP code or city stays on your device. It is only sent to find places near you, and it is never shown on your profile.',
        'There are no chats or messages between users. Rally does not save your conversations with its AI.',
        'Rally does not sell your information, show ads, or track you for advertising.',
        'Kids under 13 need a parent’s or guardian’s permission before they can add anything personal.',
        'You can delete your account and everything in it at any time (Settings → Delete my account).',
      ],
    },
    {
      h: 'What Rally keeps on its server',
      items: [
        'Account: a random code made by your device (this is how Rally knows it’s you), your nickname, account type (Student, Adult or Sponsor) and, for students, your age group (11–12, 13–14 or 15–17).',
        'Profile (only if you add them): a profile picture, a short bio (up to 500 characters), and the tag and frame you choose.',
        'Volunteering: your hours entries (place name, kind of place, number of hours, date, and whether they came from an hours sheet or a sponsor), sign-ups, levels, badges, star ratings you give and get, and messages in your Rally inbox.',
        'Email (only if you save your account or sign in on a new device): Rally keeps a one-way code made from your email (a “hash”) and a hidden version like “s***@gmail.com”. It does not keep the email address itself.',
        'Sponsors: the organization’s name and website, and the posts they make (title, description, the address of the public place, dates, age range and hours).',
        'Reports and safety: reports about places or sponsors, bans, and short notes people add to reports.',
        'Manual reviews: if a sponsor asks Rally to check their organization by hand, the details they send (organization name, website, public contact, description) are emailed to Rally’s support inbox and kept for up to 30 days.',
        'Support messages you send in the app are emailed to Rally’s support inbox, with a reply email only if you add one.',
        'Push notifications (only if you turn them on): a push code for your phone. If you turn on “New posts near me”, Rally keeps a rough area (rounded to about 7 miles) and your search radius — never your ZIP code or city.',
        'Hours reports (only if you make one): a copy of the hours in the report and your nickname, kept for about 13 months so a counselor can check it with the report’s code. The name and school you type for the PDF stay on your phone and are never sent to Rally.',
        'Profile links (only if you make one): a code that shows your public profile on the web. Turning the link off deletes the code.',
      ],
    },
    {
      h: 'What stays on your device',
      items: [
        'Your ZIP code or city, your settings (colors, language, search radius), checklist answers, saved places and volunteer days, and reminders. Deleting the app removes them.',
      ],
    },
    {
      h: 'Pictures',
      items: [
        'Profile pictures are made small on your device, then checked by an AI safety check. Pictures of real people (including you) and unsafe pictures are turned down. A picture that passes is kept and shown on your profile.',
        'Volunteer hours sheets are checked by AI to read the hours and make sure the sheet is filled in and signed. The picture is then thrown away. Rally only keeps a fingerprint (a one-way code) of the sheet so the same sheet can’t be used twice.',
      ],
    },
    {
      h: 'Who can see what',
      items: [
        'Everyone using Rally can see your public profile: nickname, picture, level and frame, tag, badges, bio, and your star rating (unless you hide it in Settings).',
        'Nobody can see your ZIP code, city, age group, email, or hours history.',
        'Sponsors see the public profiles of people who sign up for their posts, so they can confirm hours and rate volunteers. They never get contact information.',
        'Sponsor posts (including the public address of the event) are shown to people in the right age range nearby.',
      ],
    },
    {
      h: 'Services Rally uses',
      items: [
        'Vercel hosts the Rally website and server. Upstash stores Rally’s database.',
        'OpenAI checks pictures, bios and sponsor posts for safety, reads hours sheets, and suggests volunteer matches from your checklist answers and nickname. Rally never sends your ZIP code, city, email or account code to OpenAI, and the matches are not saved.',
        'Map services (Geoapify, OpenStreetMap’s Nominatim and Zippopotam.us) receive a ZIP code, city or a sponsor’s public address to find places. They never get your nickname.',
        'Email (Gmail) is used to send sign-in codes, parent-permission emails, and reports to Rally’s support inbox.',
        'Expo’s push service delivers notifications to your phone, if you turn them on. It only gets your phone’s push code and the message.',
        'Rally only shares information with these services to run the app, and never for advertising.',
      ],
    },
    {
      h: 'Children under 13',
      items: [
        'Rally is for ages 11 and up. If a student says they are 11–12, Rally asks for a parent’s or guardian’s email and sends them a link to approve the account. Rally uses that email only for this permission and to recover the account.',
        'Until a parent approves, the child can only look at places and matches. They cannot upload a picture, write a bio, scan hours sheets or sign up for events.',
        'If the parent does not approve, the account is deleted. If no one approves within 14 days, the parent’s email is deleted.',
        `Parents can ask to see or delete their child’s information at any time by emailing ${SUPPORT_EMAIL}.`,
      ],
    },
    {
      h: 'Keeping and deleting information',
      items: [
        'Your information is kept while you have an account. Settings → Delete my account removes your profile, picture, hours, badges, inbox, sign-ups and posts right away.',
        'If an account was banned, the ban stays until it ends (up to 2 weeks), so it can’t be skipped by deleting the account.',
        'Map search answers are kept for one day (by ZIP code or city, not by person) so Rally doesn’t search the same area over and over.',
      ],
    },
    {
      h: 'Safety and security',
      items: [
        'Connections to Rally are encrypted (HTTPS). Secret keys are kept on the server, never in the app. Pictures, bios, posts and reports are checked for personal information and unsafe content.',
        'No system is perfectly safe. If you think something is wrong, email us right away.',
      ],
    },
    {
      h: 'Changes',
      items: ['If this policy changes, the new version will be posted here with a new date, and big changes will be announced in the app.'],
    },
    {
      h: 'Contact',
      items: [`Questions, or want your information deleted? Email ${SUPPORT_EMAIL}.`],
    },
  ],
};

const TERMS = {
  title: 'Terms of use',
  updated: UPDATED,
  intro: 'These are the rules for using Rally. By using the app, you agree to them. If you are under 18, please read them with a parent or guardian.',
  sections: [
    {
      h: 'Who can use Rally',
      items: [
        'Students ages 11–17 and adults 18+ can use Rally to find volunteer opportunities.',
        'Students who are 11–12 need a parent’s or guardian’s permission first.',
        'Sponsors must be real organizations (like schools, libraries, city programs, nonprofits and places of worship). The person posting must be an adult (18+) who is allowed to post for that organization, and the organization must be verified by Rally before posting.',
      ],
    },
    {
      h: 'Your account',
      items: [
        'Use a nickname, not your real name. Don’t share personal information (address, phone, school, social media) anywhere in Rally.',
        'Your account is saved on your device. Add an email (Profile → Save my account) so you can sign in on a new device. Keep your sign-in codes private.',
        'Tell the truth about your age and account type.',
      ],
    },
    {
      h: 'Staying safe when you volunteer',
      items: [
        'Students should go with a trusted adult, or tell one where they’ll be.',
        'Only meet at the public place listed. Never go to someone’s home, get in a stranger’s car, or share contact information.',
        'If anything feels wrong, leave, tell a trusted adult, and report it in Rally.',
      ],
    },
    {
      h: 'Rules for sponsors',
      items: [
        'Post only real volunteer opportunities at public places, with honest dates, hours, ages and descriptions.',
        'Events for people under 18 must have an adult supervisor on site.',
        'Don’t ask volunteers for money, personal information, or to contact you outside Rally. Don’t post jobs or paid work.',
        'Confirm hours honestly and rate volunteers fairly.',
        'Follow all laws, including child-safety laws and your organization’s own rules.',
      ],
    },
    {
      h: 'Content and behavior',
      items: [
        'Be kind. No bullying, hate, sexual content, violence, drugs, alcohol or weapons.',
        'Profile pictures must not show you or any real person.',
        'Don’t fake hours, reuse hours sheets, or make fake reports.',
      ],
    },
    {
      h: 'Safety checks, reports and bans',
      items: [
        'Rally uses automatic and AI safety checks on pictures, bios, hours sheets and sponsor posts. These checks can make mistakes.',
        'A sponsor post the AI finds dangerous is removed, and the sponsor is banned for 2 weeks for falsely using the app.',
        'Sponsors reported by several people may have their posts hidden while Rally reviews them. Rally can remove content, remove verification, or ban accounts that break these rules.',
      ],
    },
    {
      h: 'Hours, levels and badges',
      items: [
        'Hours in Rally are a personal tracker. Your school or service-learning program decides which hours count for credit — always follow their rules and turn in their forms.',
        'Levels, frames, tags and badges are just for fun and have no money value.',
      ],
    },
    {
      h: 'Rally is a student project',
      items: [
        'Rally helps you find opportunities, but the events are run by the sponsors, not by Rally. Rally can’t promise that every place, post or person is safe, accurate or available.',
        'Rally is provided “as is”, and may change, pause or stop at any time.',
        'To the extent the law allows, Rally and its makers aren’t responsible for what happens at volunteer events or for losses from using the app.',
      ],
    },
    {
      h: 'Changes and contact',
      items: [
        'If these terms change, the new version will be posted here with a new date.',
        `Questions or problems? Email ${SUPPORT_EMAIL}.`,
      ],
    },
  ],
};

const SUPPORT = {
  title: 'Help & support',
  updated: UPDATED,
  intro: `Need help, found a problem, or want to report something? Email ${SUPPORT_EMAIL}. We usually answer within a few days.`,
  sections: [
    {
      h: 'Report a sponsor or a post',
      items: [
        'Open the post in Rally and tap “Report this sponsor”. Pick a reason and add a short note (no personal information). Reports go straight to Rally’s support inbox.',
        'If someone is in danger, call 911 first.',
      ],
    },
    {
      h: 'Lost your phone or reset it?',
      items: ['If you saved your account with an email (Profile → Save my account), open Rally on the new device and tap “Already have an account? Sign in”. A code will be emailed to you.'],
    },
    {
      h: 'Delete your account',
      items: [`In the app: Settings → Delete my account. Or email ${SUPPORT_EMAIL} and we’ll delete it for you.`],
    },
    {
      h: 'For parents',
      items: [
        'Kids who are 11–12 need your approval before they can add a picture, write a bio, log hours or sign up for events. Look for an email from Rally with an approve button.',
        `To see or delete your child’s information, email ${SUPPORT_EMAIL}.`,
      ],
    },
    {
      h: 'For organizations',
      items: [
        'Pick “Sponsor” when you start Rally, then verify your organization with an email at your organization’s own website, or ask for a manual review. Only verified organizations can post.',
      ],
    },
  ],
};

module.exports = { PRIVACY, TERMS, SUPPORT, SUPPORT_EMAIL, POLICY_VERSION };
