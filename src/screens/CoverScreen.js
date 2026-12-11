import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, Icon } from '../ui';
import { motionReduced, tap } from '../feel';
import { t } from '../i18n';

export const SLOGAN = 'Track your hours. Build your profile. Share your impact.';

// The cover screen. Tapping anywhere (or the button) starts Rally.
export default function CoverScreen({ onStart }) {
  const v = useRef(new Animated.Value(motionReduced() ? 1 : 0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (motionReduced()) return;
    const native = Platform.OS !== 'web';
    Animated.spring(v, { toValue: 1, damping: 14, stiffness: 120, useNativeDriver: native }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
        Animated.timing(pulse, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      ])
    ).start();
  }, []);
  const lines = t(SLOGAN).replace(/\.\s+/g, '.\n').split('\n');
  return (
    <Pressable
      onPress={() => {
        tap();
        onStart();
      }}
      accessibilityRole="button"
      accessibilityLabel={t('Start Rally.')}
      style={{ flex: 1 }}
    >
      <LinearGradient colors={C.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <View style={{ position: 'absolute', width: 360, height: 360, borderRadius: 180, top: -120, right: -140, backgroundColor: 'rgba(255,255,255,0.12)' }} />
        <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, bottom: -80, left: -110, backgroundColor: 'rgba(255,255,255,0.10)' }} />
        <Animated.View style={{ alignItems: 'center', opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
          <Image source={require('../../assets/icon.png')} style={{ width: 104, height: 104, borderRadius: 28, borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)' }} />
          <Text style={{ fontSize: 56, fontWeight: '900', color: '#fff', marginTop: 20, letterSpacing: -1.5 }}>Rally.</Text>
          <View style={{ marginTop: 12 }}>
            {lines.map((line, i) => (
              <Text key={i} style={{ fontSize: 19, color: 'rgba(255,255,255,0.95)', textAlign: 'center', fontWeight: '700', lineHeight: 28 }}>
                {line}
              </Text>
            ))}
          </View>
        </Animated.View>
        <Animated.View
          style={{
            marginTop: 52,
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }],
          }}
        >
          <View style={{ backgroundColor: '#fff', paddingVertical: 16, paddingHorizontal: 36, borderRadius: 999, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.brandDark, marginRight: 6 }}>{t('Tap to start')}</Text>
            <Icon name="arrow-forward" size={18} color={C.brandDark} />
          </View>
        </Animated.View>
      </LinearGradient>
    </Pressable>
  );
}
