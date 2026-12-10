import { Image, Pressable, Text, View } from 'react-native';
import { C, Icon } from '../ui';

// The cover screen. Tapping anywhere (or the button) starts Rally.
export default function CoverScreen({ onStart }) {
  return (
    <Pressable
      onPress={onStart}
      accessibilityRole="button"
      accessibilityLabel="Start Rally."
      style={{ flex: 1, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', padding: 32 }}
    >
      <Image source={require('../../assets/icon.png')} style={{ width: 96, height: 96, borderRadius: 24 }} />
      <Text style={{ fontSize: 52, fontWeight: '800', color: '#fff', marginTop: 20, letterSpacing: -1 }}>Rally.</Text>
      <Text style={{ fontSize: 19, color: 'rgba(255,255,255,0.86)', marginTop: 10, textAlign: 'center', fontWeight: '600', lineHeight: 27 }}>
        Find your crew.{'\n'}Change your community.
      </Text>
      <View
        style={{
          marginTop: 48,
          backgroundColor: '#fff',
          paddingVertical: 15,
          paddingHorizontal: 34,
          borderRadius: 999,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: 17, fontWeight: '700', color: C.brand, marginRight: 6 }}>Tap to start</Text>
        <Icon name="arrow-forward" size={18} color={C.brand} />
      </View>
    </Pressable>
  );
}
