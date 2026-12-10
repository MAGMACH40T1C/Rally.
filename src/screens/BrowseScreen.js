import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Chip, Header, Icon, IconTile, KIND_ICONS, ageLine, s } from '../ui';
import { PLACES } from '../data/places';
import { AGE_GROUPS } from '../data/checklist';
import { nearText } from '../data/profile';
import RealPlaces, { NearbyStatus } from '../RealPlaces';

// Age filter: shows only kinds of places that take volunteers this age (with a trusted adult).
export default function BrowseScreen({ location, nearby, openPlace, goBack, ageFilter, setAgeFilter }) {
  const group = AGE_GROUPS.find((g) => g.id === ageFilter);
  const shown = group ? PLACES.filter((p) => p.minAgeWithAdult <= group.maxAge) : PLACES;
  return (
    <View style={s.screen}>
      <Header title={`Trusted places ${nearText(location)}`} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={[s.section, { marginBottom: 10 }]}>Filter by age</Text>
        <View style={s.chips}>
          <Chip label="All ages" selected={!group} onPress={() => setAgeFilter(null)} />
          {AGE_GROUPS.map((g) => (
            <Chip key={g.id} label={g.label} selected={ageFilter === g.id} onPress={() => setAgeFilter(g.id)} />
          ))}
        </View>
        <Text style={[s.body, { fontSize: 13, marginBottom: 12 }]}>
          {group
            ? `${shown.length} of ${PLACES.length} kinds of places take volunteers ages ${group.label} (with a trusted adult).`
            : `Showing all ${PLACES.length} kinds of places.`}
        </Text>
        <NearbyStatus nearby={nearby} boxed />
        {shown.map((p) => (
          <Pressable key={p.id} onPress={() => openPlace(p.id)} style={s.card} accessibilityRole="button">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconTile name={KIND_ICONS[p.id]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{p.name}</Text>
                <Text style={[s.body, { fontSize: 13, marginTop: 1 }]}>{ageLine(p)}</Text>
              </View>
              <Icon name="chevron-forward" size={18} color={C.faint} />
            </View>
            <RealPlaces nearby={nearby} type={p.id} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
