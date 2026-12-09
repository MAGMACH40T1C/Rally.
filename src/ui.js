// Shared colors and small building blocks for every Rally. screen.
import { useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from './feel';

export const C = {
  bg: '#FFF8F0',
  card: '#FFFFFF',
  ink: '#1F2340',
  soft: '#5B6080',
  brand: '#5B3FD9',
  brandSoft: '#ECE7FF',
  accent: '#FF7A45',
  accentSoft: '#FFE9DF',
  green: '#1F9D6B',
  greenSoft: '#E2F6EE',
  line: '#E8E2D9',
};

// Shrinks a little while pressed, like buttons in real apps.
export function usePressScale() {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, speed: 40, bounciness: 6, useNativeDriver: false }).start();
  return { scale, onPressIn: () => to(0.96), onPressOut: () => to(1) };
}

export function Button({ title, onPress, disabled, kind = 'primary', style, loading }) {
  const bg = kind === 'primary' ? C.brand : kind === 'accent' ? C.accent : C.card;
  const color = kind === 'ghost' ? C.brand : '#fff';
  const press = usePressScale();
  return (
    <Animated.View style={[{ transform: [{ scale: press.scale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          tap();
          onPress && onPress();
        }}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        disabled={disabled}
        style={[
          s.btn,
          s.lift,
          { backgroundColor: bg, opacity: disabled && !loading ? 0.5 : 1, flexDirection: 'row', justifyContent: 'center' },
          kind === 'ghost' && { borderWidth: 2, borderColor: C.brand, shadowOpacity: 0, elevation: 0 },
        ]}
      >
        {loading ? <ActivityIndicator color={color} style={{ marginRight: 10 }} /> : null}
        <Text style={[s.btnText, { color }]}>{title}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Spinner({ label }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
      <ActivityIndicator color={C.brand} />
      {label ? <Text style={[s.body, { fontSize: 14, marginLeft: 10, flex: 1 }]}>{label}</Text> : null}
    </View>
  );
}

// The bottom tab bar.
export function TabBar({ tabs, active, onSelect }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <Pressable
            key={t.id}
            onPress={() => {
              tap();
              onSelect(t.id);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}
            style={s.tab}
          >
            <View style={[s.tabIcon, on && { backgroundColor: C.brandSoft }]}>
              <Text style={{ fontSize: 20, opacity: on ? 1 : 0.55 }}>{t.icon}</Text>
            </View>
            <Text style={[s.tabLabel, { color: on ? C.brand : C.soft, fontWeight: on ? '800' : '600' }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, selected, onPress }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress && onPress();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      style={[s.chip, selected && { backgroundColor: C.brand, borderColor: C.brand }]}
    >
      <Text style={[s.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Header({ title, onBack }) {
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable
          onPress={() => {
            tap();
            onBack();
          }}
          hitSlop={12}
          accessibilityRole="button"
        >
          <Text style={s.back}>‹ Back</Text>
        </Pressable>
      ) : null}
      <Text style={s.headerTitle}>{title}</Text>
    </View>
  );
}

export function Badge({ text, color = C.brand, bg = C.brandSoft }) {
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

export function ageLine(p) {
  return p.minAgeAlone > p.minAgeWithAdult
    ? `Ages ${p.minAgeWithAdult}+ with an adult · ${p.minAgeAlone}+ on your own`
    : `Ages ${p.minAgeWithAdult}+`;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 20, paddingBottom: 48 },
  h1: { fontSize: 30, fontWeight: '800', color: C.ink },
  h2: { fontSize: 20, fontWeight: '800', color: C.ink, marginTop: 22, marginBottom: 10 },
  body: { fontSize: 16, color: C.soft, lineHeight: 23 },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line,
    shadowColor: '#1F2340',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  lift: { shadowColor: '#1F2340', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EDE7DE',
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  tabIcon: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 12, marginTop: 2 },
  btn: { paddingVertical: 16, paddingHorizontal: 20, borderRadius: 16, alignItems: 'center', marginTop: 12 },
  btnText: { fontSize: 17, fontWeight: '800' },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: C.line,
    backgroundColor: C.card,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: { fontSize: 15, fontWeight: '700', color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  back: { fontSize: 17, color: C.brand, fontWeight: '700', marginBottom: 6 },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.ink },
  badge: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, marginBottom: 8 },
  badgeText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
});
