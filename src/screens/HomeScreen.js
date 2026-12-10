import { Animated, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Icon, IconText, IconTile, KIND_ICONS, SectionTitle, Spinner, s, usePressScale } from '../ui';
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
        <IconTile name={KIND_ICONS[type]} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }} numberOfLines={1}>
            {p.name}
          </Text>
          <Text style={[s.body, { fontSize: 13, marginTop: 1 }]} numberOfLines={1}>
            {kind?.name} · {p.miles} mi
          </Text>
          {p.confirmed ? <IconText icon="checkmark-circle" text="Volunteer sign-up page" color={C.green} size={12} bold style={{ marginTop: 3 }} /> : null}
        </View>
        <Icon name="chevron-forward" size={18} color={C.faint} />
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
          <Text style={{ fontSize: 22, fontWeight: '800', color: C.ink, letterSpacing: -0.3 }}>Hi, {profile.nickname}</Text>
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
                {nearText(profile.location)} · <Text style={{ color: C.brand, fontWeight: '700' }}>Change</Text>
              </Text>
            </View>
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
          <IconText icon="calendar" text="Next volunteer day" color={C.green} bold size={13} />
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, marginTop: 4 }}>{next.name}</Text>
          <Text style={[s.body, { fontSize: 14 }]}>{formatWhen(next.start)}</Text>
        </Pressable>
      ) : null}

      <View style={[s.card, s.lift, { backgroundColor: C.brand, borderColor: C.brand, marginTop: 20, padding: 22 }]}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', letterSpacing: -0.4, lineHeight: 30 }}>
          Find your crew.{'\n'}Change your community.
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 15, marginTop: 8 }}>
          Answer 5 quick questions and get volunteer matches picked for you.
        </Text>
        <Button title="Start matching" icon="sparkles" kind="light" onPress={() => go('checklist')} style={{ marginTop: 16 }} />
      </View>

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
            <Text style={{ color: C.brand, fontWeight: '700' }}>See all</Text>
          </Pressable>
        }
      >
        Near you
      </SectionTitle>
      {nearby?.status === 'loading' ? <Spinner label="Searching for places nearby..." /> : null}
      {picks.map(({ type, p }) => (
        <NearbyCard key={type} type={type} p={p} onPress={() => go('place', { placeId: type })} />
      ))}
      {nearby?.status && !['loading', 'ok', 'none'].includes(nearby.status) ? (
        <Pressable onPress={() => go('browse')}>
          <IconText icon="cloud-offline-outline" text="Nearby places couldn’t load. Open Places to try again." />
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
