// Your profile: picture + frame, level, tag, hours tracker, rating, bio and badges.
// Only your nickname is public — never your ZIP code, city or age.
import { Animated, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { Badge, Button, C, Empty, GradientCard, Header, Icon, IconText, IconTile, Note, Row, Stars, s } from '../ui';
import { FadeIn, motionReduced, tap, useCountUp } from '../feel';
import Avatar, { LevelPill, TagPill } from '../Avatar';
import { LEVEL_HOURS, MAX_LEVEL } from '../../lib/progress';
import { categoryName, niceDate } from '../Listings';
import { t } from '../i18n';
import { Collapsible, FrameRows, TagRows, frameSummary, tagSummary } from '../Collections';
import { ParentNotice } from './TrustScreens';

function Stat({ value, label, icon }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Icon name={icon} size={18} color="rgba(255,255,255,0.9)" />
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 2 }}>{value}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

function HoursCounter({ hours }) {
  const v = useCountUp(hours);
  const [shown, setShown] = useState(motionReduced() ? hours : 0);
  useEffect(() => {
    const id = v.addListener(({ value }) => setShown(Math.round(value * 10) / 10));
    return () => v.removeListener(id);
  }, []);
  return shown;
}

function PressCardNote({ onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Save my account')}>
      <Note icon="shield-checkmark-outline" text={t('Your account only lives on this phone. Tap to save it with an email, so you don’t lose your hours.')} />
    </Pressable>
  );
}

function ProgressBar({ progress }) {
  const v = useCountUp(progress, 1100);
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: C.line, overflow: 'hidden', marginTop: 8 }}>
      <Animated.View style={{ height: 10, borderRadius: 5, backgroundColor: C.brand, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

export default function ProfileScreen({ account, accountStatus, profile, go, refresh, role, onAccount }) {
  const [refreshing, setRefreshing] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showFrames, setShowFrames] = useState(false);
  const pull = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };
  const gear = (
    <Pressable
      onPress={() => {
        tap();
        go('settings');
      }}
      accessibilityRole="button"
      accessibilityLabel={t('Settings')}
      hitSlop={10}
      style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name="settings-outline" size={21} color={C.ink} />
    </Pressable>
  );

  if (!account) {
    return (
      <View style={s.screen}>
        <Header title={t('Profile')} right={gear} />
        <ScrollView contentContainerStyle={s.pad} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} tintColor={C.brand} />}>
          <Empty icon="person-circle-outline" title={profile.nickname} text={accountStatus?.message || t('Loading your profile...')}>
            <Button title={t('Try again')} icon="refresh" onPress={pull} loading={refreshing} />
          </Empty>
          <Row icon="settings-outline" title={t('Settings')} onPress={() => go('settings')} last />
        </ScrollView>
      </View>
    );
  }

  const a = account;
  const sponsor = role === 'sponsor';
  const li = a.levelInfo;
  const toNext = li.next ? Math.max(0, Math.round((li.next - a.hours) * 10) / 10) : 0;
  const earned = a.achievements.filter((x) => x.earned);

  return (
    <View style={s.screen}>
      <Header title={t('Profile')} right={gear} />
      <ScrollView contentContainerStyle={s.pad} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} tintColor={C.brand} />}>
        <FadeIn>
          <GradientCard style={{ alignItems: 'center', paddingTop: 24 }}>
            <Avatar avatar={a.avatar} nickname={a.nickname} level={sponsor ? 1 : a.level} frame={a.frame} size={96} showLevel={!sponsor} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: -0.4 }}>{a.nickname}</Text>
              {!sponsor ? <LevelPill level={a.level} /> : null}
            </View>
            {a.tag ? (
              <View style={{ marginTop: 8, alignSelf: 'center' }}>
                <TagPill tag={a.tag} />
              </View>
            ) : null}
            <Text style={{ color: 'rgba(255,255,255,0.85)', marginTop: 6, fontWeight: '600' }}>
              {sponsor ? t('Sponsor') : role === 'adult' ? t('Adult volunteer') : t('Student volunteer')}
            </Text>
            <View style={{ flexDirection: 'row', marginTop: 16, alignSelf: 'stretch' }}>
              {!sponsor ? <Stat value={<HoursCounter hours={a.hours} />} label={t('Hours')} icon="time" /> : null}
              {!sponsor ? <Stat value={a.level} label={t('Level')} icon="trending-up" /> : null}
              <Stat value={a.myRating.count ? a.myRating.rating : '–'} label={a.hideRating ? t('Rating (private)') : t('Rating')} icon={a.hideRating ? 'eye-off' : 'star'} />
              {!sponsor ? <Stat value={earned.length} label={t('Badges')} icon="ribbon" /> : null}
            </View>
          </GradientCard>
        </FadeIn>

        <ParentNotice account={a} onAccount={onAccount} />
        {!a.emailMasked && !a.needsParent ? (
          <PressCardNote onPress={() => go('save-account')} />
        ) : null}
        {!sponsor ? (
          <FadeIn index={1}>
            <View style={s.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{t('Hours tracker')}</Text>
                <Text style={{ fontSize: 13, color: C.soft, fontWeight: '600' }}>
                  {li.next ? t('{n} h to Level {l}', { n: toNext, l: li.level + 1 }) : t('Max level!')}
                </Text>
              </View>
              <ProgressBar progress={li.progress} />
              <Text style={{ fontSize: 12, color: C.faint, marginTop: 6 }}>
                {t('Level {a}: {h} h', { a: li.level, h: LEVEL_HOURS[li.level] })}
                {li.next ? `  →  ${t('Level {a}: {h} h', { a: li.level + 1, h: li.next })}` : ''}
                {`  ·  ${t('Max Level {n}', { n: MAX_LEVEL })}`}
              </Text>
              <Button title={t('Log hours')} icon="scan" onPress={() => go('log-hours')} />
              <Button title={t('Export for my counselor (PDF)')} kind="secondary" icon="document-text-outline" onPress={() => go('hours-report')} />
            </View>
          </FadeIn>
        ) : null}

        <FadeIn index={2}>
          <View style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{t('About me')}</Text>
              <Pressable onPress={() => go('edit-profile')} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Edit profile')}>
                <Text style={{ color: C.brand, fontWeight: '700' }}>{t('Edit')}</Text>
              </Pressable>
            </View>
            <Text style={[s.body, { marginTop: 6, color: a.bio ? C.ink : C.faint }]}>{a.bio || t('No bio yet. Tap Edit to write a short one (no personal info).')}</Text>
          </View>
          {a.myRating.count ? (
            <View style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{sponsor ? t('Rating from volunteers') : t('Rating from sponsors')}</Text>
                <Text style={{ fontSize: 13, color: C.soft, marginTop: 2 }}>
                  {a.hideRating ? t('Hidden from others (change in Settings)') : t('Everyone can see this')} · {t('{n} ratings', { n: a.myRating.count })}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 22, fontWeight: '900', color: C.ink }}>{a.myRating.rating}</Text>
                <Stars value={a.myRating.rating} size={14} />
              </View>
            </View>
          ) : null}
        </FadeIn>

        {!sponsor ? (
          <FadeIn index={3}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 10 }}>
              <Text style={s.section}>{t('Achievements')}</Text>
              <Pressable onPress={() => go('frames')} hitSlop={8} accessibilityRole="button">
                <Text style={{ color: C.brand, fontWeight: '700' }}>{t('Frames & tags')}</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
              {a.achievements.map((x) => (
                <View key={x.id} style={[s.card, { width: 128, marginRight: 10, alignItems: 'center', opacity: x.earned ? 1 : 0.55 }]}>
                  <IconTile name={x.earned ? x.icon : 'lock-closed'} size={46} bg={x.earned ? C.brandSoft : C.line} color={x.earned ? C.brand : C.faint} />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: C.ink, marginTop: 8, textAlign: 'center' }} numberOfLines={1}>
                    {t(x.name)}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: C.soft, textAlign: 'center', marginTop: 2 }} numberOfLines={2}>
                    {t(x.desc)}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <Collapsible
              title={t('Tags')}
              summary={tagSummary(a)}
              open={showTags}
              onToggle={() => setShowTags(!showTags)}
              showLabel={t('Show all tags')}
              hideLabel={t('Hide tags')}
              right={
                <Pressable onPress={() => go('frames')} hitSlop={8} accessibilityRole="button">
                  <Text style={{ color: C.brand, fontWeight: '700' }}>{t('Pick my tag')}</Text>
                </Pressable>
              }
            >
              <TagRows account={a} />
            </Collapsible>

            <Collapsible
              title={t('Profile frames')}
              summary={frameSummary(a)}
              open={showFrames}
              onToggle={() => setShowFrames(!showFrames)}
              showLabel={t('Show how to get every frame')}
              hideLabel={t('Hide frames')}
              right={
                <Pressable onPress={() => go('frames')} hitSlop={8} accessibilityRole="button">
                  <Text style={{ color: C.brand, fontWeight: '700' }}>{t('Pick my frame')}</Text>
                </Pressable>
              }
            >
              <FrameRows account={a} />
            </Collapsible>

            <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('Hours history')}</Text>
            {a.hoursLog.length === 0 ? (
              <Note icon="time-outline" text={t('No hours yet. Volunteer somewhere, then tap Log hours to scan your signed hours sheet, or ask the sponsor to confirm them.')} />
            ) : (
              <View style={s.group}>
                {a.hoursLog.slice(0, 8).map((h, i, arr) => (
                  <Row
                    key={h.id}
                    icon={h.how === 'sheet' ? 'document-text-outline' : 'checkmark-done-outline'}
                    title={`${h.place}`}
                    detail={`${niceDate(h.date)} · ${categoryName(h.kind)} · ${h.how === 'sheet' ? t('hours sheet') : t('sponsor confirmed')}`}
                    right={<Badge text={`+${h.hours} h`} color={C.green} bg={C.greenSoft} />}
                    last={i === arr.length - 1}
                  />
                ))}
              </View>
            )}
          </FadeIn>
        ) : null}

        <FadeIn index={4}>
          <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('More')}</Text>
          <View style={s.group}>
            <Row icon="create-outline" title={t('Edit profile')} detail={t('Picture and bio')} onPress={() => go('edit-profile')} />
            <Row icon="share-social-outline" title={t('Share my profile')} detail={a.shareOn ? t('Your link is on') : t('Get a link to show friends and family')} onPress={() => go('share-profile')} />
            <Row icon="shield-checkmark-outline" title={t('Save my account')} detail={a.emailMasked ? t('Saved with {email}', { email: a.emailMasked }) : t('Not saved yet')} onPress={() => go('save-account')} />
            {sponsor ? <Row icon="business-outline" title={t('Verify my organization')} detail={a.orgVerified ? `${t('Verified')} · ${a.orgDomain || a.orgName}` : t('Needed before you can post')} onPress={() => go('verify-org')} /> : null}
            <Row icon="help-buoy-outline" title={t('Help & support')} onPress={() => go('support')} />
            {!sponsor ? <Row icon="sparkles-outline" title={t('Frames & tags')} detail={t('Show off your level')} onPress={() => go('frames')} /> : null}
            {!sponsor ? <Row icon="heart-outline" title={t('Saved places & volunteer days')} onPress={() => go('saved')} /> : null}
            {!sponsor ? <Row icon="shield-checkmark-outline" title={t('Safety tips')} onPress={() => go('safety')} /> : null}
            <Row icon="settings-outline" title={t('Settings')} detail={t('Colors, language, search radius and more')} onPress={() => go('settings')} last />
          </View>
          <IconText icon="lock-closed-outline" text={t('Others only see your nickname, picture, level, tag, bio and rating (if not hidden). Never your ZIP code, city or age.')} size={12.5} style={{ marginTop: 4 }} />
        </FadeIn>
      </ScrollView>
    </View>
  );
}
