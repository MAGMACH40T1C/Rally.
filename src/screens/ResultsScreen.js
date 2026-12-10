import { Pressable, ScrollView, Text, View } from 'react-native';
import { Badge, Button, C, Header, Icon, IconText, IconTile, KIND_ICONS, ageLine, s } from '../ui';
import { nearText } from '../data/profile';
import RealPlaces, { NearbyStatus } from '../RealPlaces';

export default function ResultsScreen({ result, location, nearby, openPlace, go, goBack }) {
  return (
    <View style={s.screen}>
      <Header title="Your matches" onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <NearbyStatus nearby={nearby} boxed />
        <View style={[s.card, { backgroundColor: C.brand, borderColor: C.brand, padding: 18 }]}>
          <Text style={{ color: '#fff', fontSize: 19, fontWeight: '700', lineHeight: 26 }}>{result.intro}</Text>
          <IconText
            icon="location-outline"
            text={`Look for these ${nearText(location)} with a trusted adult.`}
            color="rgba(255,255,255,0.85)"
            style={{ marginTop: 10 }}
          />
        </View>

        {result.matches.map(({ place, why }, i) => (
          <Pressable key={place.id} onPress={() => openPlace(place.id)} style={s.card} accessibilityRole="button">
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <IconTile name={KIND_ICONS[place.id]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Badge text={i === 0 ? 'Top pick' : 'AI match'} icon={i === 0 ? 'star' : 'sparkles'} />
                <Text style={{ fontSize: 17, fontWeight: '700', color: C.ink, marginTop: -2 }}>{place.name}</Text>
              </View>
            </View>
            <Text style={s.body}>{why}</Text>
            <IconText icon="checkmark-circle" text={`Trusted · ${ageLine(place)}`} color={C.green} bold style={{ marginTop: 10 }} />
            <RealPlaces nearby={nearby} type={place.id} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
              <Text style={{ color: C.brand, fontWeight: '700' }}>See real places & sign-up pages</Text>
              <Icon name="chevron-forward" size={16} color={C.brand} />
            </View>
          </Pressable>
        ))}

        <View style={[s.card, { backgroundColor: C.brandSoft, borderColor: C.brandSoft }]}>
          <IconText icon="shield-checkmark" text="Safety tip" color={C.brandDark} bold size={15} />
          <Text style={[s.body, { marginTop: 6 }]}>{result.tip}</Text>
        </View>

        <Button title="All safety tips" icon="shield-checkmark-outline" kind="secondary" onPress={() => go('safety')} />
        <Button title="Change my answers" icon="create-outline" kind="secondary" onPress={goBack} />
      </ScrollView>
    </View>
  );
}
