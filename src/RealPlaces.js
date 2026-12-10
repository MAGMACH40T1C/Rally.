// Shows REAL places near the student for one kind of volunteer place:
// name, address, distance, and a link ONLY when it goes to a volunteer sign-up page.
import { Linking, Pressable, Text, View } from 'react-native';
import { C, Icon, IconText, Spinner, s } from './ui';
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

export function SignUpButton({ url }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        open(url);
      }}
      accessibilityRole="link"
      accessibilityLabel="Volunteer sign-up page"
      style={{
        marginTop: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: C.brand,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <Text style={{ fontWeight: '700', color: '#fff', marginRight: 6 }}>Volunteer sign-up</Text>
      <Icon name="open-outline" size={15} color="#fff" />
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
      style={{ paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: C.line }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink, flex: 1 }}>{p.name}</Text>
        {saved ? <Icon name="heart" size={16} color={C.brand} style={{ marginLeft: 6 }} /> : null}
        <Icon name="chevron-forward" size={18} color={C.faint} style={{ marginLeft: 6 }} />
      </View>
      {summary && summary.count ? (
        <IconText
          icon="star"
          iconColor={C.star}
          text={`${summary.rating} average · ${summary.count} rating${summary.count > 1 ? 's' : ''}`}
          color={C.ink}
          size={13}
          bold
          style={{ marginTop: 3 }}
        />
      ) : null}
      <IconText icon="location-outline" text={`${p.address || 'Address not listed — look it up with a trusted adult'} · ${p.miles} mi`} size={13} style={{ marginTop: 3 }} />
      {p.volunteerUrl ? (
        <SignUpButton url={p.volunteerUrl} />
      ) : (
        <IconText
          icon="help-circle-outline"
          text="No volunteer sign-up page found. A trusted adult can call or visit to ask."
          color={C.accent}
          size={12}
          style={{ marginTop: 6 }}
        />
      )}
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
          accessibilityLabel="Try again"
          style={{ marginTop: 10, alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.brand, flexDirection: 'row', alignItems: 'center' }}
        >
          <Icon name="refresh" size={16} color="#fff" style={{ marginRight: 6 }} />
          <Text style={{ color: '#fff', fontWeight: '700' }}>Try again</Text>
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
      <IconText icon="search-outline" text="None found within 10 miles on the map. A trusted adult can help you search." style={{ marginTop: 8 }} />
    );
  }
  if (!full) {
    const p = list[0];
    return (
      <IconText
        icon={p.confirmed ? 'checkmark-circle' : 'location-outline'}
        iconColor={p.confirmed ? C.green : C.soft}
        text={`${p.confirmed ? 'Sign up at' : 'Closest'}: ${p.name} · ${p.miles} mi`}
        color={C.ink}
        style={{ marginTop: 8 }}
      />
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
        Tap a place to rate, save, share, report it, or get reminders. “Volunteer sign-up” opens the sign-up page Rally. found on the
        place’s own website. Age rules and openings change, so check it with a trusted adult before you go. Map data {nearby.source}.
      </Text>
    </View>
  );
}
