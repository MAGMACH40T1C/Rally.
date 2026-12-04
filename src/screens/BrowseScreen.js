import { Pressable, ScrollView, Text, View } from 'react-native';
import { Badge, C, Header, ageLine, s } from '../ui';
import { PLACES } from '../data/places';
import { nearText } from '../data/profile';
import RealPlaces, { NearbyStatus } from '../RealPlaces';

export default function BrowseScreen({ location, nearby, openPlace, goBack }) {
  return (
    <View style={s.screen}>
      <Header title={`Trusted places ${nearText(location)}`} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <NearbyStatus nearby={nearby} boxed />
        {PLACES.map((p) => (
          <Pressable key={p.id} onPress={() => openPlace(p.id)} style={s.card}>
            <Badge text="✅ TRUSTED" color={C.green} bg={C.greenSoft} />
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
              {p.emoji} {p.name}
            </Text>
            <Text style={[s.body, { marginTop: 4, fontSize: 14 }]}>{ageLine(p)}</Text>
            <RealPlaces nearby={nearby} type={p.id} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
