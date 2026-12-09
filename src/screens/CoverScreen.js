import { Image, Pressable, Text, View } from 'react-native';
import { C } from '../ui';

// The cover screen. Tapping anywhere (or the button) starts Rally.
export default function CoverScreen({ onStart }) {
  return (
    <Pressable
      onPress={onStart}
      accessibilityRole="button"
      accessibilityLabel="Start Rally."
      style={{ flex: 1, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', padding: 28 }}
    >
      <Image
        source={require('../../assets/icon.png')}
        style={{ width: 112, height: 112, borderRadius: 28, borderWidth: 3, borderColor: 'rgba(255,255,255,0.35)' }}
      />
      <Text style={{ fontSize: 56, fontWeight: '900', color: '#fff', marginTop: 18 }}>Rally.</Text>
      <Text style={{ fontSize: 20, color: '#ECE7FF', marginTop: 8, textAlign: 'center', fontWeight: '700' }}>
        Volunteer hours you’ll actually enjoy.
      </Text>
      <View
        style={{ marginTop: 48, backgroundColor: '#fff', paddingVertical: 16, paddingHorizontal: 40, borderRadius: 999 }}
      >
        <Text style={{ fontSize: 18, fontWeight: '900', color: C.brand }}>Tap to start</Text>
      </View>
    </Pressable>
  );
}
