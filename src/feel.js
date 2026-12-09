// Small "real app" touches: a gentle vibration on phones, and smooth screen changes.
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

const onPhone = Platform.OS === 'ios' || Platform.OS === 'android';

// A light tap feeling when a button is pressed (phones only).
export function tap() {
  if (onPhone) Haptics.selectionAsync().catch(() => {});
}

// A happy buzz when the AI's matches arrive (phones only).
export function success() {
  if (onPhone) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

// Slides and fades a screen in. direction: 'forward' (from the right),
// 'back' (from the left) or 'tab' (fade only).
export function ScreenTransition({ direction = 'tab', children }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: direction === 'tab' ? 180 : 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, []);
  const shift = direction === 'forward' ? 36 : direction === 'back' ? -36 : 0;
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: progress,
        transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [shift, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}
