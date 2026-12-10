// Shared colors, icons and building blocks for every Rally. screen.
// Design: deep teal (trust, community) on a light cool gray, navy text,
// amber for stars, and clean line icons (Ionicons) instead of emojis.
import { useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { tap } from './feel';

export const C = {
  bg: '#F4F6F8',
  card: '#FFFFFF',
  ink: '#0F1B2D',
  soft: '#5A6577',
  faint: '#8A94A6',
  line: '#E2E7EE',
  brand: '#0E6B68',
  brandDark: '#0A5250',
  brandSoft: '#E3F1EF',
  accent: '#B5471B', // warnings and reports
  accentSoft: '#FBEDE6',
  green: '#177245',
  greenSoft: '#E4F3EA',
  star: '#F2A93B',
  starOff: '#D9DEE5',
};

// Line icons for each kind of trusted place.
export const KIND_ICONS = {
  library: 'library-outline',
  'food-bank': 'basket-outline',
  'animal-shelter': 'paw-outline',
  parks: 'leaf-outline',
  'senior-center': 'people-outline',
  'youth-club': 'basketball-outline',
  garden: 'flower-outline',
  'habitat-restore': 'hammer-outline',
  'charity-run': 'walk-outline',
  'school-club': 'school-outline',
  hospital: 'medkit-outline',
  'art-music': 'color-palette-outline',
};

export function Icon({ name, size = 20, color = C.ink, style }) {
  return <Ionicons name={name} size={size} color={color} style={style} />;
}

// A rounded square with an icon (used for kinds of places).
export function IconTile({ name, size = 44, bg = C.brandSoft, color = C.brand }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={color} />
    </View>
  );
}

// Icon + text on one line.
export function IconText({ icon, text, color = C.soft, size = 14, bold, style, iconColor }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      <Icon name={icon} size={size + 2} color={iconColor || color} style={{ marginRight: 6 }} />
      <Text style={{ fontSize: size, color, fontWeight: bold ? '700' : '400', flexShrink: 1, lineHeight: size * 1.4 }}>{text}</Text>
    </View>
  );
}

// Shrinks a little while pressed, like buttons in real apps.
export function usePressScale() {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, speed: 40, bounciness: 6, useNativeDriver: false }).start();
  return { scale, onPressIn: () => to(0.97), onPressOut: () => to(1) };
}

// kind: 'primary' (teal), 'secondary' (outlined), 'light' (white on teal), 'danger'
export function Button({ title, onPress, disabled, kind = 'primary', style, loading, icon }) {
  const look = {
    primary: { bg: C.brand, color: '#fff', border: C.brand },
    secondary: { bg: C.card, color: C.brand, border: C.line },
    ghost: { bg: C.card, color: C.brand, border: C.line },
    light: { bg: '#fff', color: C.brand, border: '#fff' },
    danger: { bg: C.accent, color: '#fff', border: C.accent },
    accent: { bg: C.card, color: C.brand, border: C.line },
  }[kind];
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
          { backgroundColor: look.bg, borderColor: look.border, opacity: disabled && !loading ? 0.5 : 1 },
          kind === 'primary' && s.lift,
        ]}
      >
        {loading ? <ActivityIndicator color={look.color} style={{ marginRight: 10 }} /> : null}
        {!loading && icon ? <Icon name={icon} size={19} color={look.color} style={{ marginRight: 8 }} /> : null}
        <Text style={[s.btnText, { color: look.color }]}>{title}</Text>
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

// The bottom tab bar. Each tab: { id, label, icon } (icon = Ionicons name without "-outline").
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
              <Icon name={on ? t.icon : `${t.icon}-outline`} size={21} color={on ? C.brand : C.faint} />
            </View>
            <Text style={[s.tabLabel, { color: on ? C.brand : C.faint, fontWeight: on ? '700' : '500' }]}>{t.label}</Text>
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
      accessibilityLabel={label}
      style={[s.chip, selected && { backgroundColor: C.brand, borderColor: C.brand }]}
    >
      {selected ? <Icon name="checkmark" size={15} color="#fff" style={{ marginRight: 4 }} /> : null}
      <Text style={[s.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Header({ title, onBack, subtitle }) {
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
          accessibilityLabel="Back"
          style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, alignSelf: 'flex-start' }}
        >
          <Icon name="chevron-back" size={20} color={C.brand} />
          <Text style={s.back}>Back</Text>
        </Pressable>
      ) : null}
      <Text style={s.headerTitle}>{title}</Text>
      {subtitle ? <Text style={[s.body, { fontSize: 14, marginTop: 2 }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Badge({ text, color = C.brand, bg = C.brandSoft, icon }) {
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      {icon ? <Icon name={icon} size={12} color={color} style={{ marginRight: 4 }} /> : null}
      <Text style={[s.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

// Small section label, like "NEAR YOU".
export function SectionTitle({ children, right }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 }}>
      <Text style={s.section}>{children}</Text>
      {right}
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
  h1: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.4 },
  h2: { fontSize: 18, fontWeight: '700', color: C.ink, marginTop: 24, marginBottom: 10, letterSpacing: -0.2 },
  section: { fontSize: 13, fontWeight: '700', color: C.soft, letterSpacing: 0.8, textTransform: 'uppercase' },
  body: { fontSize: 15, color: C.soft, lineHeight: 22 },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line,
    shadowColor: '#0F1B2D',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  lift: { shadowColor: '#0E6B68', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 6,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  tabIcon: { width: 54, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 11, marginTop: 2, letterSpacing: 0.2 },
  btn: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 12,
    borderWidth: 1.5,
  },
  btnText: { fontSize: 16, fontWeight: '700', letterSpacing: 0.1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.card,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: { fontSize: 14, fontWeight: '600', color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  header: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  back: { fontSize: 16, color: C.brand, fontWeight: '600' },
  headerTitle: { fontSize: 26, fontWeight: '800', color: C.ink, letterSpacing: -0.4 },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999, marginBottom: 8 },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
});
