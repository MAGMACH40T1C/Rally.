// Shows REAL places near the student for one kind of volunteer place:
// name, address, distance, and a sign-up or website link when one is listed.
import { Linking, Pressable, Text, View } from 'react-native';
import { C, Spinner, s } from './ui';
import { tap } from './feel';
import { placeKey, slimPlace } from './mine';
import { NEARBY_MESSAGES } from './nearby';

// Charity runs and school clubs aren't fixed places, so they get advice instead.
const NO_SEARCH = {
  'charity-run': 'Charity walks and runs happen on different days. Ask a trusted adult to check your town’s event calendar.',
  'school-club': 'Ask your school counselor which service clubs or tutoring programs count for volunteer hours.',
};

function open(url) {
  Linking.openURL(url).catch(() => {});
}

function LinkButton({ title, url, strong }) {
  return (
    <Pressable
      onPress={() => open(url)}
      accessibilityRole="link"
      style={{
        marginTop: 8,
        marginRight: 8,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: strong ? C.brand : C.brandSoft,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ fontWeight: '800', color: strong ? '#fff' : C.brand }}>{title} ↗</Text>
    </Pressable>
  );
}

function Place({ p, first, type, onOpen, summary, saved }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onOpen && onOpen(slimPlace(p, type));
      }}
      accessibilityRole="button"
      accessibilityLabel={`Open ${p.name}`}
      style={{ paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderTopColor: C.line }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink, flex: 1 }}>{p.name}</Text>
        {saved ? <Text style={{ color: C.brand, fontSize: 16, marginLeft: 6 }}>♥</Text> : null}
        <Text style={{ fontSize: 20, color: C.soft, marginLeft: 6 }}>›</Text>
      </View>
      {summary && summary.count ? (
        <Text style={{ fontSize: 13, color: '#B7791F', fontWeight: '800', marginTop: 2 }}>
          ★ {summary.rating} average · {summary.count} rating{summary.count > 1 ? 's' : ''}
        </Text>
      ) : null}
      <Text style={[s.body, { fontSize: 14, marginTop: 2 }]}>
        {p.address || 'Address not listed — look it up with a trusted adult'} · {p.miles} mi away
      </Text>
      {p.confirmed ? (
        <Text style={{ fontSize: 13, fontWeight: '800', color: C.green, marginTop: 4 }}>✅ Has a volunteer page on its own website</Text>
      ) : (
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.accent, marginTop: 4 }}>
          Volunteering not confirmed — a trusted adult can call or visit to ask.
        </Text>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {p.volunteerUrl ? <LinkButton title="Volunteer sign-up page" url={p.volunteerUrl} strong /> : null}
        {!p.volunteerUrl && p.website ? <LinkButton title="Website" url={p.website} /> : null}
      </View>
    </Pressable>
  );
}

// Loading or problem message, with a "Try again" button for temporary problems.
export function NearbyStatus({ nearby, boxed }) {
  if (!nearby || nearby.status === 'ok' || nearby.status === 'none') return null;
  if (nearby.status === 'loading') {
    return (
      <View style={boxed ? [s.card, { marginBottom: 14 }] : null}>
        <Spinner label={NEARBY_MESSAGES.loading} />
      </View>
    );
  }
  const canRetry = nearby.retry && ['unavailable', 'unavailable_online', 'busy'].includes(nearby.status);
  return (
    <View style={boxed ? [s.card, { marginBottom: 14 }] : null}>
      <Text style={[s.body, { fontSize: 14, marginTop: boxed ? 0 : 6 }]}>
        {NEARBY_MESSAGES[nearby.status] || NEARBY_MESSAGES.unavailable}
      </Text>
      {canRetry ? (
        <Pressable
          onPress={nearby.retry}
          accessibilityRole="button"
          style={{ marginTop: 10, alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.brand }}
        >
          <Text style={{ color: '#fff', fontWeight: '800' }}>↻ Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// full: the place page (all results + safety note). Otherwise: just the closest one.
export default function RealPlaces({ nearby, type, full, onOpen, summaries, savedKeys }) {
  if (NO_SEARCH[type]) return full ? <Text style={[s.body, { color: C.ink }]}>{NO_SEARCH[type]}</Text> : null;
  if (!nearby || nearby.status === 'none') return null;
  if (nearby.status !== 'ok') return full ? <NearbyStatus nearby={nearby} /> : null;
  const list = nearby.byType[type] || [];
  if (list.length === 0) {
    return (
      <Text style={[s.body, { fontSize: 14, marginTop: 6 }]}>
        None found within 10 miles on the map. A trusted adult can help you search.
      </Text>
    );
  }
  if (!full) {
    const p = list[0];
    return (
      <Text style={[s.body, { fontSize: 14, marginTop: 6, color: C.ink }]}>
        {p.confirmed ? '✅ ' : '📍 '}
        {p.confirmed ? 'Volunteer at: ' : 'Closest: '}
        <Text style={{ fontWeight: '800' }}>{p.name}</Text> · {p.miles} mi
      </Text>
    );
  }
  return (
    <View>
      {list.map((p, i) => (
        <Place
          key={p.name}
          p={p}
          first={i === 0}
          type={type}
          onOpen={onOpen}
          summary={summaries && summaries[placeKey(p)]}
          saved={savedKeys && savedKeys.has(placeKey(p))}
        />
      ))}
      <Text style={[s.body, { fontSize: 12, marginTop: 8 }]}>
        Tap a place to rate, save, share, report it, or get reminders. Real places from the map ({nearby.source}). “✅” means Rally. found a volunteer page on the place’s own website.
        Age rules and openings change, so always check the page with a trusted adult before you go.
      </Text>
    </View>
  );
}
