// An optional step-by-step tutorial that explains Rally's features.
// It opens by itself right after someone agrees to the Terms and Privacy Policy
// (they can skip it),
// and any time from Settings → Tutorial. Each step says what a feature is and how
// to use it; the "?" in the top right shows how to get to that feature.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, C, Chip, Header, Icon, s } from '../ui';
import { FadeIn, tap, success } from '../feel';
import { t } from '../i18n';

export const TUTORIAL_KEY = 'rally.tutorial.v1'; // 'done' or 'skipped' = don't open it by itself again

// Steps for volunteers (students and adults). `roles` limits a step to some people.
const VOLUNTEER_STEPS = [
  {
    icon: 'home',
    title: 'Home: your starting point',
    what: 'Home shows your level and hours, your next volunteer day, trusted places near you, and new posts from organizations.',
    how: ['Pull down to refresh.', 'Tap “Change” under your name to change your area.'],
    where: ['Tap Home (the house) at the bottom of the screen.'],
  },
  {
    icon: 'sparkles',
    roles: ['student'],
    title: 'Match: find what you’ll enjoy',
    what: 'Answer a few quick questions about what you like. Rally’s AI suggests kinds of volunteering that fit you.',
    how: ['Open the Match tab.', 'Pick your age, interests and free time.', 'Tap a suggestion to see places near you.'],
    where: ['Tap Match (the sparkles) at the bottom of the screen.'],
  },
  {
    icon: 'location',
    title: 'Places: trusted spots near you',
    what: 'See libraries, animal shelters, food banks and more near you, plus posts from verified organizations.',
    how: ['Use the age chips to only see what fits your age.', 'Switch to the Map to see where things are.', 'Open the Calendar to see upcoming events and spots left.'],
    where: ['Tap Places (the map pin) at the bottom of the screen.', 'At the top, tap List, Map or Calendar to switch views.'],
  },
  {
    icon: 'megaphone',
    title: 'Sign up for events',
    what: 'Organizations post volunteer events. You can sign up right in Rally, and it reminds you before the day.',
    how: ['Open a post in Places or on Home.', 'Tap Sign up.', 'Signed-up events show in your calendar and Saved list.'],
    where: ['Tap Places at the bottom, or look at “From sponsors near you” on Home.', 'Tap a post to open it.', 'Tap Sign up near the bottom.'],
  },
  {
    icon: 'star',
    title: 'Rate and tag places',
    what: 'After you visit, give a place 1–5 stars. Then pick up to 5 words like “Fun” or “Too crowded”. Everyone sees the averages.',
    how: ['Open a place.', 'Tap the stars to rate it.', 'Pick tags and tap Save tags.'],
    where: ['Tap Places at the bottom of the screen.', 'Tap a place in the list.', 'Scroll down to “Rate your experience”.'],
  },
  {
    icon: 'time',
    title: 'Log your hours',
    what: 'Scan your signed hours sheet, or have the organization confirm your hours in Rally. Confirmed hours count toward your level.',
    how: ['Go to Profile → Log hours.', 'Take a photo of your signed sheet.', 'Or sign up through a post so the sponsor can confirm.'],
    where: ['Tap Profile (the person) at the bottom of the screen.', 'Tap Log hours.'],
  },
  {
    icon: 'trophy',
    title: 'Levels, achievements and frames',
    what: 'Every hour helps you level up (1 to 20). Unlock achievements, fancy profile frames and gold tags.',
    how: ['Go to Profile → Frames & tags.', 'Each frame and tag says how to get it.'],
    where: ['Tap Profile at the bottom of the screen.', 'Scroll down and tap Frames & tags.'],
  },
  {
    icon: 'document-text',
    title: 'Hours report and sharing',
    what: 'Make a PDF of your hours, places, dates and sponsor confirmations for a school counselor. You can also share a link to your public profile.',
    how: ['Profile → Export for my counselor (PDF).', 'Profile → Share my profile to turn your link on or off.'],
    where: ['Tap Profile at the bottom of the screen.', 'Tap Export for my counselor (PDF).', 'For your link, tap Share my profile.'],
  },
  {
    icon: 'mail',
    title: 'Inbox',
    what: 'Rally sends you news here: confirmed hours, new posts near you, level-ups and reminders. There are no chats with strangers.',
    how: ['Open the Inbox tab.', 'A number on the tab means something new.'],
    where: ['Tap Inbox (the envelope) at the bottom of the screen.'],
  },
  {
    icon: 'shield-checkmark',
    title: 'Safety and settings',
    what: 'Rally uses nicknames only, checks every post for safety, and lets you report a problem. Make Rally yours in Settings.',
    how: ['Profile → Safety tips.', 'Settings: colors, Spanish, bigger text, search radius and reminders.', 'Settings → Help & support to email us.'],
    where: ['Tap Profile at the bottom of the screen.', 'Tap Safety tips, or tap the gear in the top right for Settings.'],
  },
];

// Steps for sponsors (organizations).
const SPONSOR_STEPS = [
  {
    icon: 'business',
    title: 'Verify your organization',
    what: 'Before you can post, Rally checks that you really work for the organization, with a work email code or a quick review.',
    how: ['Settings → Verify my organization.', 'Enter your work email and the code we send.'],
    where: ['Tap Profile at the bottom of the screen.', 'Tap the gear in the top right to open Settings.', 'Tap Verify my organization.'],
  },
  {
    icon: 'add-circle',
    title: 'Post a volunteer event',
    what: 'Tell volunteers what, when and where, how many spots there are and which ages can come. An AI checks each post for safety.',
    how: ['Open the Post tab.', 'Fill in the details and tap Post.'],
    where: ['Tap Post (the plus) at the bottom of the screen.'],
  },
  {
    icon: 'megaphone',
    title: 'My posts',
    what: 'See all your posts, how many people signed up, and spots left. Close a post when it’s full or done.',
    how: ['Open the My posts tab.', 'Tap a post to see details.'],
    where: ['Tap My posts (the megaphone) at the bottom of the screen.'],
  },
  {
    icon: 'people',
    title: 'Confirm volunteers’ hours',
    what: 'After the event, confirm who came and how many hours they did. It shows up on their profile and hours report.',
    how: ['Open the Volunteers tab.', 'Pick the people who came and confirm their hours.'],
    where: ['Tap Volunteers at the bottom of the screen.'],
  },
  {
    icon: 'mail',
    title: 'Inbox',
    what: 'Rally lets you know when someone signs up or when something needs your attention.',
    how: ['Open the Inbox tab.'],
    where: ['Tap Inbox (the envelope) at the bottom of the screen.'],
  },
  {
    icon: 'settings',
    title: 'Settings and help',
    what: 'Change colors and language, and get help or report a problem.',
    how: ['Profile → Settings.', 'Settings → Help & support.'],
    where: ['Tap Profile at the bottom of the screen.', 'Tap the gear in the top right to open Settings.'],
  },
];

export function tutorialSteps(role) {
  if (role === 'sponsor') return SPONSOR_STEPS;
  return VOLUNTEER_STEPS.filter((st) => !st.roles || st.roles.includes(role || 'student'));
}

export function markTutorial(value) {
  return AsyncStorage.setItem(TUTORIAL_KEY, value).catch(() => {});
}

function QuestionButton({ onPress }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={t('How do I get there?')}
      hitSlop={10}
      style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="help" size={24} color={C.brand} />
    </Pressable>
  );
}

function SkipLink({ onPress }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={t('Skip the tutorial')}
      hitSlop={10}
      style={{ alignSelf: 'center', paddingVertical: 6 }}
    >
      <Text style={{ color: C.soft, fontWeight: '800', fontSize: 15 }}>{t('Skip tutorial')}</Text>
    </Pressable>
  );
}

// firstTime = it opened by itself after agreeing, so show "Skip tutorial".
// role = null when the person hasn't set up yet: they pick which tutorial to see.
const WHO = [
  ['student', 'Student'],
  ['adult', 'Adult'],
  ['sponsor', 'Organization'],
];

export default function TutorialScreen({ role: givenRole, goBack, firstTime }) {
  const [picked, setPicked] = useState('student');
  const role = givenRole || picked;
  const steps = tutorialSteps(role);
  const [index, setIndex] = useState(-1); // -1 = the list of topics
  const [help, setHelp] = useState(false); // the "How to get there" page
  const step = steps[index];
  const last = index === steps.length - 1;

  function finish() {
    markTutorial('done');
    success();
    goBack();
  }
  function skip() {
    markTutorial('skipped');
    goBack();
  }

  if (index < 0)
    return (
      <View style={s.screen}>
        <Header title={t('Tutorial')} onBack={firstTime ? null : goBack} subtitle={t('{n} short steps · skip any time', { n: steps.length })} right={firstTime ? <SkipLink onPress={skip} /> : null} />
        <ScrollView contentContainerStyle={s.pad}>
          <FadeIn>
            {firstTime ? <Text style={[s.h2, { marginBottom: 6 }]}>{t('Welcome to Rally!')}</Text> : null}
            {!givenRole ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: C.ink, marginBottom: 8 }}>{t('I am a…')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {WHO.map(([id, label]) => (
                    <Chip key={id} label={t(label)} selected={picked === id} onPress={() => setPicked(id)} />
                  ))}
                </View>
              </View>
            ) : null}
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
            {firstTime ? <SkipLink onPress={skip} /> : null}
          </FadeIn>
        </ScrollView>
      </View>
    );

  // The "?" page: how to get to this feature in the app.
  if (help)
    return (
      <View style={s.screen}>
        <Header title={t('How to get there')} onBack={() => setHelp(false)} subtitle={t(step.title)} />
        <ScrollView contentContainerStyle={s.pad}>
          <FadeIn>
            <View style={{ alignItems: 'center', marginVertical: 8 }}>
              <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="map" size={40} color={C.brand} />
              </View>
            </View>
            <View style={[s.card, { marginTop: 10 }]}>
              {step.where.map((w, k) => (
                <View key={w} style={{ flexDirection: 'row', marginBottom: k === step.where.length - 1 ? 0 : 12 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 1 }}>
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{k + 1}</Text>
                  </View>
                  <Text style={[s.body, { flex: 1, fontSize: 16, lineHeight: 24, color: C.ink }]}>{t(w)}</Text>
                </View>
              ))}
            </View>
            <Text style={[s.body, { fontSize: 14, marginTop: 4, textAlign: 'center' }]}>{t('You can finish the tutorial first. It will still be here in Settings → Tutorial.')}</Text>
            <Button title={t('Back to the tutorial')} icon="arrow-back" kind="secondary" onPress={() => setHelp(false)} style={{ marginTop: 16 }} />
          </FadeIn>
        </ScrollView>
      </View>
    );

  return (
    <View style={s.screen}>
      <Header title={t('Tutorial')} onBack={() => setIndex(-1)} subtitle={t('Step {a} of {b}', { a: index + 1, b: steps.length })} right={<QuestionButton onPress={() => setHelp(true)} />} />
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
          <Text style={[s.body, { fontSize: 14, textAlign: 'center' }]}>{t('Not sure where this is? Tap ? at the top.')}</Text>
        </FadeIn>
      </ScrollView>
      <View style={{ padding: 20, paddingTop: 8 }}>
        <View style={{ flexDirection: 'row' }}>
          <Button title={t('Back')} kind="secondary" icon="arrow-back" disabled={index === 0} onPress={() => setIndex(index - 1)} style={{ flex: 1, marginRight: 8 }} />
          <Button title={last ? t('Finish') : t('Next')} icon={last ? 'checkmark' : 'arrow-forward'} onPress={() => (last ? finish() : setIndex(index + 1))} style={{ flex: 1 }} />
        </View>
        {firstTime && !last ? <View style={{ marginTop: 10 }}><SkipLink onPress={skip} /></View> : null}
      </View>
    </View>
  );
}
