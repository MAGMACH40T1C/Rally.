import { Pressable, ScrollView, Text } from 'react-native';
import { Button, C, s } from '../ui';
import { nearText } from '../data/profile';

export default function HomeScreen({ go, profile, editProfile }) {
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad}>
      <Text style={[s.h1, { fontSize: 44, color: C.brand, marginTop: 12 }]}>Rally.</Text>
      <Text style={[s.h1, { fontSize: 24, marginTop: 6 }]}>Hi, {profile.nickname}!</Text>
      <Pressable onPress={editProfile} accessibilityRole="button" hitSlop={8}>
        <Text style={[s.body, { marginTop: 4 }]}>
          📍 {nearText(profile.location)} · <Text style={{ color: C.brand, fontWeight: '800' }}>Change</Text>
        </Text>
      </Pressable>

      <Button title="✨ Find my matches" onPress={() => go('checklist')} style={{ marginTop: 28 }} />
      <Button title="📍 Browse trusted places" kind="ghost" onPress={() => go('browse')} />
      <Button title="🛡️ Safety tips" kind="accent" onPress={() => go('safety')} />
    </ScrollView>
  );
}
