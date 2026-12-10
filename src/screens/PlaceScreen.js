import { ScrollView, Text, View } from 'react-native';
import { Badge, Button, C, Header, IconText, IconTile, KIND_ICONS, ageLine, s } from '../ui';
import { getPlace } from '../data/places';
import { nearText } from '../data/profile';
import RealPlaces from '../RealPlaces';

export default function PlaceScreen({ placeId, location, nearby, go, goBack, openRealPlace, summaries, savedKeys }) {
  const p = getPlace(placeId);
  if (!p) return null;
  return (
    <View style={s.screen}>
      <Header title={p.name} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconTile name={KIND_ICONS[p.id]} />
          <View style={{ marginLeft: 12, marginTop: 8 }}>
            <Badge text="Trusted kind of place" icon="checkmark-circle" color={C.green} bg={C.greenSoft} />
          </View>
        </View>

        <Text style={s.h2}>What you’ll do</Text>
        <Text style={[s.body, { color: C.ink }]}>{p.description}</Text>

        <Text style={s.h2}>Minimum age</Text>
        <View style={s.card}>
          <IconText icon="person-outline" text={ageLine(p)} color={C.ink} size={16} bold />
          <Text style={[s.body, { marginTop: 4, fontSize: 14 }]}>
            Every location sets its own rules, so always check with the place first.
          </Text>
        </View>

        <Text style={s.h2}>How to start</Text>
        <Text style={[s.body, { color: C.ink }]}>{p.howToStart}</Text>

        <Text style={s.h2}>Real places {nearText(location)}</Text>
        <View style={s.card}>
          <RealPlaces nearby={nearby} type={p.id} full onOpen={openRealPlace} summaries={summaries} savedKeys={savedKeys} />
        </View>

        <View style={[s.card, { backgroundColor: C.brandSoft, borderColor: C.brandSoft, marginTop: 18 }]}>
          <IconText
            icon="shield-checkmark"
            text="Make sure a trusted adult is always with you or knows exactly where you are."
            color={C.brandDark}
            size={15}
            bold
          />
        </View>

        <Button title="Safety tips" icon="shield-checkmark-outline" kind="secondary" onPress={() => go('safety')} />
      </ScrollView>
    </View>
  );
}
