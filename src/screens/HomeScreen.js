import { Animated, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_KEY, TutorialCard, markTutorial } from './TutorialScreen';
import { Button, C, GradientCard, Icon, IconText, IconTile, KIND_ICONS, PressCard, SectionTitle, Spinner, s, usePressScale } from '../ui';
import { FadeIn, tap } from '../feel';
import { nearText } from '../data/profile';
import { getPlace } from '../data/places';
import { formatWhen, upcoming } from '../reminders';
import Avatar, { LevelPill, TagPill } from '../Avatar';
import { ListingCard } from '../Listings';
import { SLOGAN } from './CoverScreen';
import { t } from '../i18n';
import Logo from '../Logo';
import { ParentNotice } from './TrustScreens';

// A few real nearby places, confirmed volunteer pages first.
function topNearby(nearby) {
  if (!nearby || nearby.status !== 'ok') return [];
  const all = Object.entries(nearby.byType).flatMap(([type, list]) => (list[0] ? [{ type, p: list[0] }] : []));
  return all.sort((a, b) => (b.p.confirmed ? 1 : 0) - (a.p.confirmed ? 1 : 0) || a.p.miles - b.p.miles).slice(0, 4);
}

function NearbyCard({ type, p, onPress }) {
  const kind = getPlace(type);
  const press = usePressScale();
  return (
    <Animated.View style={{ transform: [{ scale: press.scale }] }}>
      <Pressable
        onPress={() => {
          tap();
          onPress();
        }}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        accessibilityRole="button"
        style={[s.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 10 }]}
      >
        <IconTile name={KIND_ICONS[type]} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }} numberOfLines={1}>
            {p.name}
          </Text>
          <Text style={[s.body, { fontSize: 13, marginTop: 1 }]} numberOfLines={1}>
            {kind?.name} · {p.miles} mi
          </Text>
          {p.confirmed ? <IconText icon="checkmark-circle" text={t('Volunteer sign-up page')} color={C.green} size={12} bold style={{ marginTop: 3 }} /> : null}
        </View>
        <Icon name="chevron-forward" size={18} color={C.faint} />
      </Pressable>
    </Animated.View>
  );
}

// My level, hours and the progress to the next level.
function MyProgress({ account, go }) {
  if (!account) return null;
  const li = account.levelInfo;
  return (
    <PressCard onPress={() => go('profile')} label={t('Profile')} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
      <Avatar avatar={account.avatar} nickname={account.nickname} level={account.level} frame={account.frame} size={50} />
      <View style={{ flex: 1, marginLeft: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: C.ink }}>{account.hours}</Text>
          <Text style={{ fontSize: 14, color: C.soft, fontWeight: '700', marginLeft: 4 }}>{t('hours')}</Text>
          <LevelPill level={account.level} />
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden', marginTop: 6 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: C.brand, width: `${Math.round(li.progress * 100)}%` }} />
        </View>
        {account.tag ? <View style={{ marginTop: 6 }}><TagPill tag={account.tag} size="small" /></View> : null}
        <Text style={{ fontSize: 12, color: C.soft, marginTop: 4 }}>
          {li.next ? t('{n} h to Level {l}', { n: Math.round((li.next - account.hours) * 10) / 10, l: li.level + 1 }) : t('Max level!')}
        </Text>
      </View>
      <Icon name="chevron-forward" size={18} color={C.faint} />
    </PressCard>
  );
}

export default function HomeScreen({ go, profile, nearby, events, editProfile, account, listings, reloadListings, role, onAccount }) {
  const picks = topNearby(nearby);
  const next = upcoming(events)[0];
  const [refreshing, setRefreshing] = useState(false);
  // The optional tutorial card: shown until the person finishes it or says no thanks.
  const [showTutorial, setShowTutorial] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(TUTORIAL_KEY)
      .then((v) => setShowTutorial(!v))
      .catch(() => {});
  }, []);
  const posts = (listings.listings || []).filter((l) => !l.signedUp);
  const mine = (listings.listings || []).filter((l) => l.signedUp);
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.pad}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={C.brand}
          onRefresh={async () => {
            setRefreshing(true);
            await reloadListings();
            setRefreshing(false);
          }}
        />
      }
    >
      <FadeIn>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <Logo size={40} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, letterSpacing: -0.3 }}>{t('Hi, {name}', { name: profile.nickname })}</Text>
            <Pressable
              onPress={() => {
                tap();
                editProfile();
              }}
              accessibilityRole="button"
              hitSlop={8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="location-outline" size={14} color={C.soft} style={{ marginRight: 4 }} />
                <Text style={[s.body, { fontSize: 14 }]}>
                  {nearText(profile.location)} · <Text style={{ color: C.brand, fontWeight: '700' }}>{t('Change')}</Text>
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
        <MyProgress account={account} go={go} />
      </FadeIn>
      <View style={{ marginTop: 12 }}>
        <ParentNotice account={account} onAccount={onAccount} />
      </View>
      {showTutorial ? (
        <FadeIn index={1}>
          <TutorialCard
            onStart={() => {
              tap();
              setShowTutorial(false);
              go('tutorial');
            }}
            onHide={() => {
              tap();
              setShowTutorial(false);
              markTutorial('hidden');
            }}
          />
        </FadeIn>
      ) : null}

      {next ? (
        <FadeIn index={1}>
          <Pressable
            onPress={() => {
              tap();
              go('saved');
            }}
            accessibilityRole="button"
            style={[s.card, { backgroundColor: C.greenSoft, borderColor: C.greenSoft, marginTop: 6, marginBottom: 0 }]}
          >
            <IconText icon="calendar" text={t('Next volunteer day')} color={C.green} bold size={13} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, marginTop: 4 }}>{next.name}</Text>
            <Text style={[s.body, { fontSize: 14 }]}>{formatWhen(next.start)}</Text>
          </Pressable>
        </FadeIn>
      ) : null}

      <FadeIn index={2}>
        <GradientCard style={{ marginTop: 14, padding: 22 }}>
          <Text style={{ color: '#fff', fontSize: 23, fontWeight: '900', letterSpacing: -0.4, lineHeight: 30 }}>
            {t(SLOGAN).replace(/\.\s+/g, '.\n')}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 15, marginTop: 8 }}>
            {role === 'adult' ? t('Find places that need adult volunteers, then log your hours.') : t('Answer 5 quick questions and get volunteer matches picked for you.')}
          </Text>
          <Button title={role === 'adult' ? t('Find places') : t('Start matching')} icon={role === 'adult' ? 'location' : 'sparkles'} kind="light" onPress={() => go(role === 'adult' ? 'browse' : 'checklist')} style={{ marginTop: 16 }} />
        </GradientCard>
      </FadeIn>

      {mine.length ? (
        <>
          <SectionTitle>{t('Your sign-ups')}</SectionTitle>
          {mine.map((l, i) => (
            <ListingCard key={l.id} l={l} index={i} onPress={() => go('listing', { listing: l })} />
          ))}
        </>
      ) : null}

      <SectionTitle
        right={
          posts.length ? (
            <Pressable
              onPress={() => {
                tap();
                go('browse');
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={{ color: C.brand, fontWeight: '700' }}>{t('See all')}</Text>
            </Pressable>
          ) : null
        }
      >
        {t('From sponsors near you')}
      </SectionTitle>
      {listings.status === 'loading' ? <Spinner label={t('Loading...')} /> : null}
      {listings.status === 'ok' && !posts.length ? (
        <PressCard onPress={() => go('settings')} label={t('Try a bigger radius')} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconTile name="megaphone-outline" />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontWeight: '800', color: C.ink, fontSize: 15 }}>{t('No posts near you yet')}</Text>
            <Text style={{ color: C.soft, fontSize: 13, marginTop: 2 }}>{t('Try a bigger search radius in Settings — or check the trusted places below.')}</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={C.faint} />
        </PressCard>
      ) : null}
      {listings.status !== 'loading' && listings.status !== 'ok' && listings.message ? <IconText icon="cloud-offline-outline" text={listings.message} /> : null}
      {posts.slice(0, 3).map((l, i) => (
        <ListingCard key={l.id} l={l} index={i} onPress={() => go('listing', { listing: l })} />
      ))}

      <SectionTitle
        right={
          <Pressable
            onPress={() => {
              tap();
              go('browse');
            }}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={{ color: C.brand, fontWeight: '700' }}>{t('See all')}</Text>
          </Pressable>
        }
      >
        {t('Trusted places near you')}
      </SectionTitle>
      {nearby?.status === 'loading' ? <Spinner label={t('Searching for places nearby...')} /> : null}
      {picks.map(({ type, p }, i) => (
        <FadeIn key={type} index={i}>
          <NearbyCard type={type} p={p} onPress={() => go('place', { placeId: type })} />
        </FadeIn>
      ))}
      {nearby?.status && !['loading', 'ok', 'none'].includes(nearby.status) ? (
        <Pressable onPress={() => go('browse')}>
          <IconText icon="cloud-offline-outline" text={t('Nearby places couldn’t load. Open Places to try again.')} />
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
