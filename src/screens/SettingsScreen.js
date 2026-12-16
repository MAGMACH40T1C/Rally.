// Settings: colors, language, search radius, motion, vibration, reminders,
// rating privacy, and your account.
import { useState } from 'react';
import { pushProblem, turnOffPush, turnOnPush } from '../push';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, C, Header, Icon, IconText, Row, THEMES, Toggle, s } from '../ui';
import { FadeIn, tap } from '../feel';
import { LANGUAGES, t } from '../i18n';
import { RADIUS_CHOICES } from '../settings';
import { SLOGAN } from './CoverScreen';
import Logo from '../Logo';
import { PRIVACY } from '../data/legal';

function Group({ title, children, index }) {
  return (
    <FadeIn index={index}>
      <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{title}</Text>
      <View style={s.group}>{children}</View>
    </FadeIn>
  );
}

export default function SettingsScreen({ settings, setSettings, account, onHideRating, goBack, editBasics, switchRole, deleteAccount, role, go, showTour, onAccount, location }) {
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState(null);
  const problem = pushProblem();
  async function setPush(on, newPosts) {
    setPushBusy(true);
    setPushMsg(null);
    const r = on ? await turnOnPush({ newPosts, location, radius: settings.radius }) : await turnOffPush();
    setPushBusy(false);
    if (r.status === 'ok' && r.account) onAccount(r.account);
    else setPushMsg(r.message || t('Something went wrong. Please try again.'));
  }
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const set = (k, v) => setSettings({ ...settings, [k]: v });
  const sponsor = role === 'sponsor';

  return (
    <View style={s.screen}>
      <Header title={t('Settings')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <FadeIn>
          <Text style={[s.section, { marginBottom: 10 }]}>{t('Color scheme')}</Text>
          <View style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}>
            <Logo size={56} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ fontSize: 15.5, fontWeight: '800', color: C.ink }}>{t('App icon')}</Text>
              <Text style={{ fontSize: 13, color: C.soft, marginTop: 2 }}>{t('The Rally icon changes with your colors.')}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            {Object.entries(THEMES).map(([id, th]) => {
              const on = settings.theme === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    tap();
                    set('theme', id);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={t(th.label)}
                  style={{ width: '31%', marginBottom: 10, borderRadius: 16, borderWidth: 2, borderColor: on ? C.brand : C.line, backgroundColor: th.card, padding: 8, alignItems: 'center' }}
                >
                  <View style={{ width: '100%', height: 54, alignItems: 'center', justifyContent: 'center' }}>
                    <Logo size={50} colors={th.grad} />
                    {on ? <Icon name="checkmark-circle" size={20} color={C.brand} style={{ position: 'absolute', right: 2, top: -2, backgroundColor: th.card, borderRadius: 10 }} /> : null}
                  </View>
                  <View style={{ flexDirection: 'row', marginTop: 6 }}>
                    {[th.brand, th.accent, th.star].map((c, i) => (
                      <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c, marginHorizontal: 2 }} />
                    ))}
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: th.ink, marginTop: 4 }} numberOfLines={1}>
                    {t(th.label)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FadeIn>

        <Group title={t('Language')} index={1}>
          {LANGUAGES.map((l, i) => (
            <Row
              key={l.id}
              icon="language-outline"
              title={l.label}
              right={<Icon name={settings.language === l.id ? 'radio-button-on' : 'radio-button-off'} size={21} color={C.brand} />}
              onPress={() => set('language', l.id)}
              last={i === LANGUAGES.length - 1}
            />
          ))}
        </Group>

        {!sponsor ? (
          <FadeIn index={2}>
            <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('Search radius')}</Text>
            <View style={[s.card, { paddingBottom: 10 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <Text style={{ fontSize: 30, fontWeight: '900', color: C.brand }}>{settings.radius}</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.soft, marginLeft: 6 }}>{t('miles')}</Text>
              </View>
              <Text style={[s.body, { fontSize: 13 }]}>{t('How far to look for places and sponsor posts (3–20 miles).')}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
                {RADIUS_CHOICES.map((r) => {
                  const on = settings.radius === r;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => {
                        tap();
                        set('radius', r);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={t('{n} miles', { n: r })}
                      style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.brand : C.brandSoft }}
                    >
                      <Text style={{ fontWeight: '800', color: on ? '#fff' : C.brand }}>{r}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </FadeIn>
        ) : null}

        <Group title={t('App')} index={3}>
          <Row icon="sparkles-outline" title={t('Reduce motion')} detail={t('Fewer animations')} right={<Toggle value={settings.reduceMotion} onChange={(v) => set('reduceMotion', v)} label={t('Reduce motion')} />} />
          <Row icon="phone-portrait-outline" title={t('Vibration')} detail={t('Small buzz when you tap')} right={<Toggle value={settings.haptics} onChange={(v) => set('haptics', v)} label={t('Vibration')} />} />
          <Row icon="notifications-outline" title={t('Reminders')} detail={t('Before your volunteer days')} right={<Toggle value={settings.reminders} onChange={(v) => set('reminders', v)} label={t('Reminders')} />} last />
        </Group>

        <Group title={t('Push notifications')} index={4}>
          {problem ? (
            <View style={{ padding: 14 }}>
              <IconText icon="notifications-off-outline" text={problem} />
            </View>
          ) : (
            <>
              <Row
                icon="notifications-outline"
                title={role === 'sponsor' ? t('Sign-ups, ratings and messages') : t('Hours, ratings and messages')}
                detail={role === 'sponsor' ? t('When someone signs up or rates your event') : t('When a sponsor confirms your hours or rates you')}
                right={<Toggle value={Boolean(account && account.pushOn)} onChange={(v) => setPush(v, account && account.pushPosts)} label={t('Push notifications')} />}
                last={role === 'sponsor'}
              />
              {role !== 'sponsor' ? (
                <Row
                  icon="megaphone-outline"
                  title={t('New posts near me')}
                  detail={t('Uses a rough area (about 7 miles wide), never your ZIP or city')}
                  right={<Toggle value={Boolean(account && account.pushPosts)} onChange={(v) => setPush(true, v)} label={t('New posts near me')} />}
                  last
                />
              ) : null}
            </>
          )}
          {pushBusy ? <View style={{ padding: 10 }}><IconText icon="hourglass-outline" text={t('Saving...')} /></View> : null}
          {pushMsg ? <View style={{ paddingHorizontal: 14, paddingBottom: 12 }}><IconText icon="alert-circle" text={pushMsg} color={C.accent} /></View> : null}
        </Group>

        <Group title={t('Privacy')} index={4}>
          <Row
            icon="eye-off-outline"
            title={t('Hide my rating')}
            detail={t('Others won’t see your star rating. You still can.')}
            right={account ? <Toggle value={account.hideRating} onChange={onHideRating} label={t('Hide my rating')} /> : <Text style={{ color: C.faint }}>–</Text>}
            last
          />
        </Group>

        <Group title={t('Account')} index={5}>
          <Row
            icon="shield-checkmark-outline"
            title={t('Save my account')}
            detail={account && account.emailMasked ? t('Saved with {email}', { email: account.emailMasked }) : t('Not saved yet — add an email so you can sign in on a new phone')}
            onPress={() => go('save-account')}
          />
          {role === 'sponsor' ? (
            <Row icon="business-outline" title={t('Verify my organization')} detail={account && account.orgVerified ? t('Verified') : t('Needed before you can post')} onPress={() => go('verify-org')} />
          ) : null}
          <Row icon="person-outline" title={t('Nickname & area')} detail={t('Change your nickname or ZIP / city')} onPress={editBasics} />
          <Row icon="swap-horizontal-outline" title={t('Switch account type')} detail={t('Student, Adult or Sponsor')} onPress={switchRole} />
          <Row icon="trash-outline" title={t('Delete my account')} detail={t('Removes your profile, hours and inbox')} danger onPress={() => setConfirmDelete(true)} last />
        </Group>

        <Group title={t('Help')} index={6}>
          <Row icon="help-buoy-outline" title={t('Help & support')} detail={t('Email us, report a problem')} onPress={() => go('support')} />
          <Row icon="school-outline" title={t('Tutorial')} detail={t('Learn what every part of Rally does')} onPress={() => go('tutorial')} />
          <Row icon="play-circle-outline" title={t('Show the tour again')} onPress={showTour} />
          <Row icon="lock-closed-outline" title={t('Privacy policy')} detail={t('You agreed on {d}', { d: PRIVACY.updated })} onPress={() => go('legal', { doc: 'privacy' })} />
          <Row icon="document-text-outline" title={t('Terms of use')} onPress={() => go('legal', { doc: 'terms' })} last />
        </Group>

        <FadeIn index={7}>
          <View style={{ alignItems: 'center', marginTop: 20 }}>
            <Logo size={48} style={{ marginBottom: 8 }} />
            <Text style={{ fontWeight: '900', fontSize: 18, color: C.brand }}>Rally</Text>
            <Text style={{ fontSize: 13, color: C.soft, textAlign: 'center', marginTop: 4 }}>{t(SLOGAN)}</Text>
            <Text style={{ fontSize: 12, color: C.faint, marginTop: 4 }}>{t('Version {v} · Presidential SI Challenge', { v: '2.0' })}</Text>
          </View>
        </FadeIn>
      </ScrollView>

      <Modal visible={confirmDelete} transparent animationType="fade" onRequestClose={() => setConfirmDelete(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <View style={[s.card, { width: '100%', maxWidth: 360, padding: 22 }]}>
            <Text style={[s.h2, { marginTop: 0 }]}>{t('Delete your account?')}</Text>
            <IconText icon="warning" text={t('Your profile, hours, badges and inbox will be deleted. This can’t be undone.')} color={C.accent} />
            <Button
              title={t('Delete everything')}
              kind="danger"
              icon="trash"
              loading={deleting}
              onPress={async () => {
                setDeleting(true);
                await deleteAccount();
                setDeleting(false);
                setConfirmDelete(false);
              }}
            />
            <Button title={t('Cancel')} kind="secondary" onPress={() => setConfirmDelete(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
