// Saved tab: favorite places and volunteer days (with reminders).
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { C, Header, Icon, IconText, IconTile, KIND_ICONS, SectionTitle, s } from '../ui';
import { tap } from '../feel';
import { formatWhen, googleCalendarUrl, downloadIcs, upcoming } from '../reminders';
import { Platform } from 'react-native';
import { t } from '../i18n';

export default function SavedScreen({ favorites, events, openRealPlace, onRemoveFavorite, onRemoveEvent, goBack }) {
  const soon = upcoming(events);
  return (
    <View style={s.screen}>
      <Header title={t('Saved')} subtitle={t('Your places and volunteer days, kept on this device.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <View style={{ marginTop: -18 }}>
          <SectionTitle>{t('My volunteer days')}</SectionTitle>
        </View>
        {soon.length === 0 ? (
          <View style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}>
            <IconTile name="calendar-outline" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '800', color: C.ink, fontSize: 15 }}>{t('No volunteer days yet')}</Text>
              <Text style={{ color: C.soft, fontSize: 13, marginTop: 2 }}>{t('Signed up somewhere? Open the place and tap “Add day” to get reminders.')}</Text>
            </View>
          </View>
        ) : null}
        {soon.map((e) => (
          <View key={e.id} style={s.card}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{e.name}</Text>
            <IconText icon="time-outline" text={`${formatWhen(e.start)} · ${e.hours} hour${e.hours > 1 ? 's' : ''}`} style={{ marginTop: 4 }} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              <SmallLink label="Google Calendar" onPress={() => Linking.openURL(googleCalendarUrl(e)).catch(() => {})} />
              {Platform.OS === 'web' ? <SmallLink label="Apple / Outlook" onPress={() => downloadIcs(e)} /> : null}
              <SmallLink label="Remove" danger onPress={() => onRemoveEvent(e.id)} />
            </View>
          </View>
        ))}

        <SectionTitle>{t('Saved places')}</SectionTitle>
        {favorites.length === 0 ? (
          <View style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}>
            <IconTile name="heart-outline" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '800', color: C.ink, fontSize: 15 }}>{t('Nothing saved yet')}</Text>
              <Text style={{ color: C.soft, fontSize: 13, marginTop: 2 }}>{t('Tap Save on any place you like and it shows up here.')}</Text>
            </View>
          </View>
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
            <IconTile name={KIND_ICONS[p.type] || 'location-outline'} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{p.name}</Text>
              <Text style={[s.body, { fontSize: 13 }]} numberOfLines={1}>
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
              <Icon name="heart" size={22} color={C.brand} />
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
      <Text style={{ fontWeight: '700', fontSize: 13, color: danger ? C.accent : C.brand }}>{label}</Text>
    </Pressable>
  );
}
