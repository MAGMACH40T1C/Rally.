// An optional step-by-step tutorial that explains Rally's features.
// Open it from the "New to Rally?" card on Home, or Settings → Tutorial.
// Each step says what a feature is, how to use it, and has a "Show me" button
// that jumps right to it.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, C, Header, Icon, s } from '../ui';
import { FadeIn, tap, success } from '../feel';
import { t } from '../i18n';

export const TUTORIAL_KEY = 'rally.tutorial.v1'; // 'done' or 'hidden' = don't show the Home card

// Steps for volunteers (students and adults). `roles` limits a step to some people.
const VOLUNTEER_STEPS = [
  {
    icon: 'home',
    title: 'Home: your starting point',
    what: 'Home shows your level and hours, your next volunteer day, trusted places near you, and new posts from organizations.',
    how: ['Pull down to refresh.', 'Tap “Change” under your name to change your area.'],
    go: 'home',
  },
  {
    icon: 'sparkles',
    roles: ['student'],
    title: 'Match: find what you’ll enjoy',
    what: 'Answer a few quick questions about what you like. Rally’s AI suggests kinds of volunteering that fit you.',
    how: ['Open the Match tab.', 'Pick your age, interests and free time.', 'Tap a suggestion to see places near you.'],
    go: 'checklist',
  },
  {
    icon: 'location',
    title: 'Places: trusted spots near you',
    what: 'See libraries, animal shelters, food banks and more near you, plus posts from verified organizations.',
    how: ['Use the age chips to only see what fits your age.', 'Switch to the Map to see where things are.', 'Open the Calendar to see upcoming events and spots left.'],
    go: 'browse',
  },
  {
    icon: 'megaphone',
    title: 'Sign up for events',
    what: 'Organizations post volunteer events. You can sign up right in Rally, and it reminds you before the day.',
    how: ['Open a post in Places or on Home.', 'Tap Sign up.', 'Signed-up events show in your calendar and Saved list.'],
    go: 'browse',
  },
  {
    icon: 'star',
    title: 'Rate and tag places',
    what: 'After you visit, give a place 1–5 stars. Then pick up to 5 words like “Fun” or “Too crowded”. Everyone sees the averages.',
    how: ['Open a place.', 'Tap the stars to rate it.', 'Pick tags and tap Save tags.'],
    go: 'browse',
  },
  {
    icon: 'time',
    title: 'Log your hours',
    what: 'Scan your signed hours sheet, or have the organization confirm your hours in Rally. Confirmed hours count toward your level.',
    how: ['Go to Profile → Log hours.', 'Take a photo of your signed sheet.', 'Or sign up through a post so the sponsor can confirm.'],
    go: 'profile',
  },
  {
    icon: 'trophy',
    title: 'Levels, achievements and frames',
    what: 'Every hour helps you level up (1 to 20). Unlock achievements, fancy profile frames and gold tags.',
    how: ['Go to Profile → Frames & tags.', 'Each frame and tag says how to get it.'],
    go: 'frames',
    fallback: 'profile', // Frames need an account; open Profile until it's ready
  },
  {
    icon: 'document-text',
    title: 'Hours report and sharing',
    what: 'Make a PDF of your hours, places, dates and sponsor confirmations for a school counselor. You can also share a link to your public profile.',
    how: ['Profile → Export for my counselor (PDF).', 'Profile → Share my profile to turn your link on or off.'],
    go: 'profile',
  },
  {
    icon: 'mail',
    title: 'Inbox',
    what: 'Rally sends you news here: confirmed hours, new posts near you, level-ups and reminders. There are no chats with strangers.',
    how: ['Open the Inbox tab.', 'A number on the tab means something new.'],
    go: 'inbox',
  },
  {
    icon: 'shield-checkmark',
    title: 'Safety and settings',
    what: 'Rally uses nicknames only, checks every post for safety, and lets you report a problem. Make Rally yours in Settings.',
    how: ['Profile → Safety tips.', 'Settings: colors, Spanish, bigger text, search radius and reminders.', 'Settings → Help & support to email us.'],
    go: 'settings',
  },
];

// Steps for sponsors (organizations).
const SPONSOR_STEPS = [
  {
    icon: 'business',
    title: 'Verify your organization',
    what: 'Before you can post, Rally checks that you really work for the organization, with a work email code or a quick review.',
    how: ['Settings → Verify my organization.', 'Enter your work email and the code we send.'],
    go: 'verify-org',
    fallback: 'settings',
  },
  {
    icon: 'add-circle',
    title: 'Post a volunteer event',
    what: 'Tell volunteers what, when and where, how many spots there are and which ages can come. An AI checks each post for safety.',
    how: ['Open the Post tab.', 'Fill in the details and tap Post.'],
    go: 'new-post',
  },
  {
    icon: 'megaphone',
    title: 'My posts',
    what: 'See all your posts, how many people signed up, and spots left. Close a post when it’s full or done.',
    how: ['Open the My posts tab.', 'Tap a post to see details.'],
    go: 'posts',
  },
  {
    icon: 'people',
    title: 'Confirm volunteers’ hours',
    what: 'After the event, confirm who came and how many hours they did. It shows up on their profile and hours report.',
    how: ['Open the Volunteers tab.', 'Pick the people who came and confirm their hours.'],
    go: 'volunteers',
  },
  {
    icon: 'mail',
    title: 'Inbox',
    what: 'Rally lets you know when someone signs up or when something needs your attention.',
    how: ['Open the Inbox tab.'],
    go: 'inbox',
  },
  {
    icon: 'settings',
    title: 'Settings and help',
    what: 'Change colors and language, and get help or report a problem.',
    how: ['Profile → Settings.', 'Settings → Help & support.'],
    go: 'settings',
  },
];

export function tutorialSteps(role) {
  if (role === 'sponsor') return SPONSOR_STEPS;
  return VOLUNTEER_STEPS.filter((st) => !st.roles || st.roles.includes(role || 'student'));
}

export function markTutorial(value) {
  return AsyncStorage.setItem(TUTORIAL_KEY, value).catch(() => {});
}

// The card on Home that offers the tutorial (it's optional).
export function TutorialCard({ onStart, onHide }) {
  return (
    <View style={[s.card, { backgroundColor: C.brandSoft, borderColor: C.brandSoft, marginTop: 6, marginBottom: 0 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Icon name="school" size={26} color={C.brand} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{t('New to Rally?')}</Text>
          <Text style={[s.body, { fontSize: 14 }]}>{t('Take a quick tutorial to learn what everything does.')}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        <Button title={t('Start tutorial')} icon="play" onPress={onStart} style={{ flex: 1, marginRight: 8 }} />
        <Button title={t('No thanks')} kind="secondary" onPress={onHide} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

export default function TutorialScreen({ role, goBack, go, hasAccount }) {
  const steps = tutorialSteps(role);
  const [index, setIndex] = useState(-1); // -1 = the list of topics
  const step = steps[index];
  const last = index === steps.length - 1;

  function finish() {
    markTutorial('done');
    success();
    goBack();
  }
  function showMe() {
    markTutorial('done');
    tap();
    goBack();
    // Let the back step finish, then open the feature.
    setTimeout(() => go(step.fallback && !hasAccount ? step.fallback : step.go), 0);
  }

  if (index < 0)
    return (
      <View style={s.screen}>
        <Header title={t('Tutorial')} onBack={goBack} subtitle={t('{n} short steps · skip any time', { n: steps.length })} />
        <ScrollView contentContainerStyle={s.pad}>
          <FadeIn>
            <Text style={[s.body, { fontSize: 16, lineHeight: 23, marginBottom: 12 }]}>{t('Start from the beginning, or tap a topic to learn just that part.')}</Text>
            <Button title={t('Start from the beginning')} icon="play" onPress={() => setIndex(0)} style={{ marginBottom: 16 }} />
            {steps.map((st, i) => (
              <Pressable
                key={st.title}
                onPress={() => {
                  tap();
                  setIndex(i);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${t('Step {a} of {b}', { a: i + 1, b: steps.length })}: ${t(st.title)}`}
                style={[s.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 10 }]}
              >
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                  <Icon name={st.icon} size={20} color={C.brand} />
                </View>
                <Text style={{ flex: 1, fontSize: 15.5, fontWeight: '700', color: C.ink }}>{t(st.title)}</Text>
                <Icon name="chevron-forward" size={18} color={C.faint} />
              </Pressable>
            ))}
          </FadeIn>
        </ScrollView>
      </View>
    );

  return (
    <View style={s.screen}>
      <Header title={t('Tutorial')} onBack={() => setIndex(-1)} subtitle={t('Step {a} of {b}', { a: index + 1, b: steps.length })} />
      <View style={{ height: 6, backgroundColor: C.line, marginHorizontal: 20, borderRadius: 3 }} accessibilityLabel={t('Step {a} of {b}', { a: index + 1, b: steps.length })}>
        <View style={{ height: 6, width: `${((index + 1) / steps.length) * 100}%`, backgroundColor: C.brand, borderRadius: 3 }} />
      </View>
      <ScrollView contentContainerStyle={s.pad}>
        <FadeIn key={index}>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <LinearGradient colors={C.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={step.icon} size={52} color="#fff" />
            </LinearGradient>
            <Text style={[s.h1, { textAlign: 'center', marginTop: 18 }]}>{t(step.title)}</Text>
          </View>
          <Text style={[s.body, { fontSize: 16.5, lineHeight: 24, marginTop: 10, textAlign: 'center' }]}>{t(step.what)}</Text>
          <View style={[s.card, { marginTop: 18 }]}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: C.ink, marginBottom: 8 }}>{t('How to use it')}</Text>
            {step.how.map((h, k) => (
              <View key={h} style={{ flexDirection: 'row', marginBottom: 8 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', marginRight: 10, marginTop: 1 }}>
                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{k + 1}</Text>
                </View>
                <Text style={[s.body, { flex: 1, fontSize: 15, lineHeight: 22 }]}>{t(h)}</Text>
              </View>
            ))}
          </View>
          <Button title={t('Show me')} icon="navigate" kind="secondary" onPress={showMe} style={{ marginTop: 4 }} />
        </FadeIn>
      </ScrollView>
      <View style={{ flexDirection: 'row', padding: 20, paddingTop: 8 }}>
        <Button title={t('Back')} kind="secondary" icon="arrow-back" disabled={index === 0} onPress={() => setIndex(index - 1)} style={{ flex: 1, marginRight: 8 }} />
        <Button title={last ? t('Finish') : t('Next')} icon={last ? 'checkmark' : 'arrow-forward'} onPress={() => (last ? finish() : setIndex(index + 1))} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
