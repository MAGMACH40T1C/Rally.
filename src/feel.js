// Small "real app" touches: gentle vibrations on phones, springy screen changes,
// and items that fade in one after another. Settings can turn off vibration and
// motion ("Reduce motion").
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const onPhone = Platform.OS === 'ios' || Platform.OS === 'android';
const nativeDriver = Platform.OS !== 'web';
const prefs = { haptics: true, reduceMotion: false };

export function setFeel(next) {
  Object.assign(prefs, next);
}
export const motionReduced = () => prefs.reduceMotion;

// A light tap feeling when a button is pressed (phones only).
export function tap() {
  if (onPhone && prefs.haptics) Haptics.selectionAsync().catch(() => {});
}

// A happy buzz when something good happens (phones only).
export function success() {
  if (onPhone && prefs.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
export function warn() {
  if (onPhone && prefs.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}

// Slides a screen in with a soft spring. direction: 'forward' (from the right),
// 'back' (from the left), 'up' (rises from below) or 'tab' (fade + tiny lift).
export function ScreenTransition({ direction = 'tab', children }) {
  const progress = useRef(new Animated.Value(prefs.reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (prefs.reduceMotion) return;
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: nativeDriver,
      damping: 22,
      stiffness: direction === 'tab' ? 260 : 210,
      mass: 0.9,
    }).start();
  }, []);
  const shiftX = direction === 'forward' ? 48 : direction === 'back' ? -48 : 0;
  const shiftY = direction === 'up' ? 60 : direction === 'tab' ? 10 : 0;
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0.9, 1], extrapolate: 'clamp' }),
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [shiftX, 0] }) },
          { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [shiftY, 0] }) },
          { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [direction === 'tab' ? 0.985 : 1, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

// Fades and lifts its content in. Give list items increasing "index" values
// so they appear one after another.
export function FadeIn({ index = 0, delay = 0, children, style }) {
  const v = useRef(new Animated.Value(prefs.reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (prefs.reduceMotion) return;
    Animated.timing(v, {
      toValue: 1,
      duration: 380,
      delay: delay + Math.min(index, 10) * 55,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

// A number that counts up (for hours and levels).
export function useCountUp(target, duration = 900) {
  const v = useRef(new Animated.Value(prefs.reduceMotion ? target : 0)).current;
  useEffect(() => {
    if (prefs.reduceMotion) return v.setValue(target);
    Animated.timing(v, { toValue: target, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [target]);
  return v;
}

// A value that loops 0 → 1 forever (for spinning or glowing frames).
export function useLoop(duration = 4000, on = true) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on || prefs.reduceMotion) return;
    const anim = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: nativeDriver }));
    anim.start();
    return () => anim.stop();
  }, [on]);
  return v;
}
