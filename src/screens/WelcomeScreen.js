import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, Chip, Icon, IconText, s } from '../ui';
import { FadeIn, tap } from '../feel';
import { checkLocation, nicknameProblem } from '../data/profile';
import { AGE_GROUPS } from '../data/checklist';
import { t } from '../i18n';
import { LegalModal } from './TrustScreens';

export const ROLES = [
  { id: 'student', icon: 'school', title: 'Student', text: 'Ages 11–17. Find volunteer places for your age, track your hours, level up.' },
  { id: 'adult', icon: 'person', title: 'Adult', text: 'Ages 18+. Find volunteer places for adults and track your hours.' },
  { id: 'sponsor', icon: 'business', title: 'Sponsor', text: 'Post volunteer opportunities, confirm volunteers’ hours and rate how they did.' },
];

// Sponsors can use a team name with spaces ("Parks Team"); people use one-word nicknames.
function nameProblem(text, role) {
  if (role !== 'sponsor') return nicknameProblem(text);
  if (/\d/.test(text) || /@/.test(text)) return 'Please don’t use numbers or emails in your name.';
  if (text.length > 20) return 'Keep it short (20 letters or less).';
  return null;
}

// The first page: who you are (Student / Adult / Sponsor), nickname and general location.
// parentDone: this account was already approved by a parent (after signing in).
export default function WelcomeScreen({ profile, onDone, saving, problem, onSignIn, parentDone }) {
  const [parentEmail, setParentEmail] = useState('');
  const [legal, setLegal] = useState(null);
  const [role, setRole] = useState(profile.role || '');
  const [ageGroup, setAgeGroup] = useState(profile.ageGroup || '');
  const [nickname, setNickname] = useState(profile.nickname || '');
  const [place, setPlace] = useState(profile.location?.label || '');
  const [tried, setTried] = useState(false);

  const nick = nickname.trim();
  const nickError = nick ? nameProblem(nick, role) : role === 'sponsor' ? 'Please add a name for your team.' : 'Please pick a nickname.';
  const loc = checkLocation(place);
  const roleError = !role ? 'Please pick Student, Adult or Sponsor.' : role === 'student' && !ageGroup ? 'Please pick your age group.' : null;
  const needsParentEmail = role === 'student' && ageGroup === '11-12' && !parentDone;
  const parentError = needsParentEmail && !/^\S+@\S+\.\S+$/.test(parentEmail.trim()) ? 'Please type a parent’s or guardian’s email.' : null;
  const canGo = !roleError && !nickError && !loc.problem && !parentError;

  function next() {
    setTried(true);
    if (canGo) onDone({ role, ageGroup: role === 'student' ? ageGroup : '', nickname: nick, location: loc.location }, needsParentEmail ? parentEmail.trim() : '');
  }

  const err = (text) => <IconText icon="alert-circle" text={t(text)} color={C.accent} bold style={{ marginTop: 6 }} />;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <FadeIn>
        <Text style={[s.section, { marginTop: 16, color: C.brand }]}>{t('Welcome to Rally.')}</Text>
        <Text style={[s.h1, { marginTop: 6 }]}>{t('Let’s get you set up')}</Text>
      </FadeIn>

      <FadeIn index={1}>
        <Text style={s.h2}>{t('I am a...')}</Text>
        {ROLES.map((r) => {
          const on = role === r.id;
          return (
            <Pressable
              key={r.id}
              onPress={() => {
                tap();
                setRole(r.id);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t(r.title)}
              style={[s.card, { flexDirection: 'row', alignItems: 'center', borderWidth: 2, borderColor: on ? C.brand : C.line, backgroundColor: on ? C.brandSoft : C.card }]}
            >
              <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: on ? C.brand : C.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={r.icon} size={23} color={on ? '#fff' : C.brand} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{t(r.title)}</Text>
                <Text style={{ fontSize: 13.5, color: C.soft, marginTop: 2, lineHeight: 19 }}>{t(r.text)}</Text>
              </View>
              <Icon name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? C.brand : C.faint} />
            </Pressable>
          );
        })}
        {role === 'student' ? (
          <FadeIn>
            <Text style={s.label}>{t('How old are you?')}</Text>
            <View style={s.chips}>
              {AGE_GROUPS.map((g) => (
                <Chip key={g.id} label={g.label} selected={ageGroup === g.id} onPress={() => setAgeGroup(g.id)} />
              ))}
            </View>
            {needsParentEmail ? (
              <FadeIn>
                <View style={[s.card, { borderColor: C.star, backgroundColor: '#FFF7DD', marginTop: 4 }]}>
                  <IconText icon="people" text={t('Kids under 13 need a parent’s OK')} color="#7A5200" bold />
                  <Text style={[s.body, { fontSize: 13.5, color: C.ink, marginTop: 4 }]}>
                    {t('A US law (COPPA) says a parent or guardian must approve before you add a picture, bio or hours. We’ll email them a link. You can still look around while you wait.')}
                  </Text>
                  <TextInput
                    value={parentEmail}
                    onChangeText={setParentEmail}
                    placeholder={t('Parent’s or guardian’s email')}
                    placeholderTextColor={C.faint}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={120}
                    style={[s.input, { marginTop: 10 }]}
                    accessibilityLabel={t('Parent’s or guardian’s email')}
                  />
                  {tried && parentError ? err(parentError) : null}
                </View>
              </FadeIn>
            ) : null}
          </FadeIn>
        ) : null}
        {tried && roleError ? err(roleError) : null}
      </FadeIn>

      <FadeIn index={2}>
        <Text style={s.h2}>{role === 'sponsor' ? t('What’s your team called?') : t('What do you want to be called?')}</Text>
        <TextInput
          value={nickname}
          onChangeText={setNickname}
          placeholder={role === 'sponsor' ? t('Like “Parks Team”') : t('A nickname, like “Sky”')}
          placeholderTextColor={C.faint}
          autoCorrect={false}
          autoComplete="off"
          maxLength={20}
          style={[s.input, { fontSize: 17, paddingVertical: 14 }]}
          accessibilityLabel={t('Nickname')}
        />
        <IconText icon="lock-closed-outline" text={t('Nicknames only. Please don’t use your real name.')} style={{ marginTop: 8 }} />
        {tried && nickError ? err(nickError) : null}
      </FadeIn>

      <FadeIn index={3}>
        <Text style={s.h2}>{t('What is your general location?')}</Text>
        <TextInput
          value={place}
          onChangeText={setPlace}
          placeholder={t('ZIP code, or City, State')}
          placeholderTextColor={C.faint}
          autoCorrect={false}
          autoComplete="off"
          textContentType="none"
          maxLength={40}
          style={[s.input, { fontSize: 17, paddingVertical: 14 }]}
          onSubmitEditing={next}
          accessibilityLabel={t('ZIP code, or City, State')}
        />
        <IconText
          icon="shield-checkmark-outline"
          text={t('Like 10001, or Austin, TX. Never type your home address. It stays on this device, is only used to find places near you, and is never shown on your profile.')}
          style={{ marginTop: 8 }}
        />
        {tried && loc.problem ? err(loc.problem) : null}
      </FadeIn>

      {problem ? <View style={{ marginTop: 12 }}>{err(problem)}</View> : null}
      <View style={{ height: 12 }} />
      <Button title={t('Continue')} icon="arrow-forward" onPress={next} loading={saving} disabled={saving} />
      <Text style={{ fontSize: 12.5, color: C.soft, textAlign: 'center', marginTop: 12, lineHeight: 18 }}>
        {t('By continuing, you agree to the')}{' '}
        <Text style={{ color: C.brand, fontWeight: '700' }} onPress={() => setLegal('terms')} accessibilityRole="link">
          {t('Terms of use')}
        </Text>{' '}
        {t('and')}{' '}
        <Text style={{ color: C.brand, fontWeight: '700' }} onPress={() => setLegal('privacy')} accessibilityRole="link">
          {t('Privacy policy')}
        </Text>
        .
      </Text>
      {onSignIn ? <Button title={t('Already have an account? Sign in')} kind="ghost" icon="log-in-outline" onPress={onSignIn} /> : null}
      <LegalModal doc={legal} onClose={() => setLegal(null)} />
    </ScrollView>
  );
}
