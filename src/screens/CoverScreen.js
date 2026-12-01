import { Pressable, Text, View } from 'react-native';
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
      <Text style={{ fontSize: 72 }}>🙌</Text>
      <Text style={{ fontSize: 64, fontWeight: '900', color: '#fff', marginTop: 8 }}>Rally.</Text>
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
