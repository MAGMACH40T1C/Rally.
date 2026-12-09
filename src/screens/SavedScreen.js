// Saved tab: favorite places and volunteer days (with reminders).
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Header, s } from '../ui';
import { tap } from '../feel';
import { getPlace } from '../data/places';
import { formatWhen, googleCalendarUrl, downloadIcs, upcoming } from '../reminders';
import { Platform } from 'react-native';

export default function SavedScreen({ favorites, events, openRealPlace, onRemoveFavorite, onRemoveEvent }) {
  const soon = upcoming(events);
  return (
    <View style={s.screen}>
      <Header title="Saved" />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={[s.h2, { marginTop: 0 }]}>🗓️ My volunteer days</Text>
        {soon.length === 0 ? (
          <Text style={[s.body, { fontSize: 14 }]}>Signed up somewhere? Open the place and tap “Add day” to get reminders.</Text>
        ) : null}
        {soon.map((e) => (
          <View key={e.id} style={s.card}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: C.ink }}>{e.name}</Text>
            <Text style={[s.body, { fontSize: 14 }]}>
              {formatWhen(e.start)} · {e.hours} hour{e.hours > 1 ? 's' : ''}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              <SmallLink label="Google Calendar ↗" onPress={() => Linking.openURL(googleCalendarUrl(e)).catch(() => {})} />
              {Platform.OS === 'web' ? <SmallLink label="Apple / Outlook" onPress={() => downloadIcs(e)} /> : null}
              <SmallLink label="Remove" danger onPress={() => onRemoveEvent(e.id)} />
            </View>
          </View>
        ))}

        <Text style={s.h2}>♥ Saved places</Text>
        {favorites.length === 0 ? (
          <Text style={[s.body, { fontSize: 14 }]}>Tap ♡ Save on any place to keep it here.</Text>
        ) : null}
        {favorites.map((p) => (
          <Pressable
            key={p.key}
            onPress={() => {
              tap();
              openRealPlace(p);
            }}
            style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}
            accessibilityRole="button"
          >
            <Text style={{ fontSize: 24, marginRight: 12 }}>{getPlace(p.type)?.emoji || '📍'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{p.name}</Text>
              <Text style={[s.body, { fontSize: 13 }]} numberOfLines={1}>
                {p.confirmed ? '✅ Volunteer page · ' : ''}
                {p.address || `${p.miles} mi away`}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                tap();
                onRemoveFavorite(p);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${p.name} from Saved`}
              hitSlop={10}
            >
              <Text style={{ fontSize: 22, color: C.brand }}>♥</Text>
            </Pressable>
          </Pressable>
        ))}
        <View style={{ height: 8 }} />
      </ScrollView>
    </View>
  );
}

function SmallLink({ label, onPress, danger }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      style={{ marginRight: 8, marginTop: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: danger ? C.accentSoft : C.brandSoft }}
    >
      <Text style={{ fontWeight: '800', fontSize: 13, color: danger ? C.accent : C.brand }}>{label}</Text>
    </Pressable>
  );
}
