import { Animated, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Spinner, s, usePressScale } from '../ui';
import { tap } from '../feel';
import { nearText } from '../data/profile';
import { getPlace } from '../data/places';
import { formatWhen, upcoming } from '../reminders';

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
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          <Text style={{ fontSize: 24 }}>{kind?.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }} numberOfLines={1}>
            {p.name}
          </Text>
          <Text style={[s.body, { fontSize: 13 }]} numberOfLines={1}>
            {p.confirmed ? '✅ Volunteer page · ' : ''}
            {p.miles} mi away
          </Text>
        </View>
        <Text style={{ fontSize: 22, color: C.soft }}>›</Text>
      </Pressable>
    </Animated.View>
  );
}

export default function HomeScreen({ go, profile, nearby, events, editProfile }) {
  const picks = topNearby(nearby);
  const next = upcoming(events)[0];
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 40, height: 40, borderRadius: 11, marginRight: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: C.ink }}>Hi, {profile.nickname}!</Text>
          <Pressable
            onPress={() => {
              tap();
              editProfile();
            }}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={[s.body, { fontSize: 14 }]}>
              📍 {nearText(profile.location)} · <Text style={{ color: C.brand, fontWeight: '800' }}>Change</Text>
            </Text>
          </Pressable>
        </View>
      </View>

      {next ? (
        <Pressable
          onPress={() => {
            tap();
            go('saved');
          }}
          accessibilityRole="button"
          style={[s.card, { backgroundColor: C.greenSoft, borderColor: C.greenSoft, marginTop: 18, marginBottom: 0 }]}
        >
          <Text style={{ fontWeight: '900', color: C.green }}>🗓️ Next volunteer day</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 2 }}>{next.name}</Text>
          <Text style={[s.body, { fontSize: 14 }]}>{formatWhen(next.start)}</Text>
        </Pressable>
      ) : null}

      <View style={[s.card, s.lift, { backgroundColor: C.brand, borderColor: C.brand, marginTop: 22, padding: 20 }]}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900' }}>Find volunteering you’ll love</Text>
        <Text style={{ color: '#ECE7FF', fontSize: 15, marginTop: 6, fontWeight: '600' }}>Answer 5 quick questions.</Text>
        <Button title="✨ Start matching" kind="ghost" onPress={() => go('checklist')} style={{ marginTop: 14 }} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 18, marginBottom: 10 }}>
        <Text style={[s.h2, { marginTop: 0, marginBottom: 0 }]}>Near you</Text>
        <Pressable
          onPress={() => {
            tap();
            go('browse');
          }}
          hitSlop={8}
        >
          <Text style={{ color: C.brand, fontWeight: '800' }}>See all ›</Text>
        </Pressable>
      </View>
      {nearby?.status === 'loading' ? <Spinner label="Searching for places nearby..." /> : null}
      {picks.map(({ type, p }) => (
        <NearbyCard key={type} type={type} p={p} onPress={() => go('place', { placeId: type })} />
      ))}
      {nearby?.status && !['loading', 'ok', 'none'].includes(nearby.status) ? (
        <Pressable onPress={() => go('browse')}>
          <Text style={[s.body, { fontSize: 14 }]}>Nearby places couldn’t load. Open Places to try again.</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
