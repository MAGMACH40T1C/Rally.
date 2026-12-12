// Shared colors, icons and building blocks for every Rally screen.
// Design: warm Sunset colors by default (switchable in Settings), clean line
// icons (Ionicons) instead of emojis.
import { useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { tap } from './feel';
import { t } from './i18n';

// Color schemes. "sunset" (red, orange, yellow) is the default. Settings can
// switch them; applyTheme() changes C and the shared styles in place.
export const THEMES = {
  sunset: {
    label: 'Sunset', dark: false,
    bg: '#FBF7F3', card: '#FFFFFF', ink: '#1F1915', soft: '#6B6058', faint: '#A0958C', line: '#F0E6DD',
    brand: '#E14D2A', brandDark: '#B53A1C', brandSoft: '#FDEDE7', grad: ['#E0362B', '#F07A2A', '#F8B62D'],
    accent: '#A3123A', accentSoft: '#FCE8EE', green: '#2E7D4F', greenSoft: '#E6F4EC', star: '#F5A90A', starOff: '#E6DDD5',
  },
  teal: {
    label: 'Teal', dark: false,
    bg: '#F4F6F8', card: '#FFFFFF', ink: '#0F1B2D', soft: '#5A6577', faint: '#8A94A6', line: '#E2E7EE',
    brand: '#0E6B68', brandDark: '#0A5250', brandSoft: '#E3F1EF', grad: ['#0A5250', '#0E6B68', '#3FA796'],
    accent: '#B5471B', accentSoft: '#FBEDE6', green: '#177245', greenSoft: '#E4F3EA', star: '#F2A93B', starOff: '#D9DEE5',
  },
  ocean: {
    label: 'Ocean', dark: false,
    bg: '#F3F6FB', card: '#FFFFFF', ink: '#0E1A2E', soft: '#56637A', faint: '#8B97AC', line: '#E1E7F0',
    brand: '#1F5FD1', brandDark: '#174AA6', brandSoft: '#E6EEFC', grad: ['#174AA6', '#1F5FD1', '#35A0E8'],
    accent: '#B3261E', accentSoft: '#FBE9E7', green: '#1E7A46', greenSoft: '#E5F3EA', star: '#F2A93B', starOff: '#D8DEE8',
  },
  grape: {
    label: 'Grape', dark: false,
    bg: '#F7F5FB', card: '#FFFFFF', ink: '#1C1530', soft: '#625A78', faint: '#9890AE', line: '#E9E4F2',
    brand: '#6D3FD1', brandDark: '#5530A8', brandSoft: '#EFE9FC', grad: ['#5530A8', '#6D3FD1', '#C04FD6'],
    accent: '#B3261E', accentSoft: '#FBE9E7', green: '#1E7A46', greenSoft: '#E5F3EA', star: '#F2A93B', starOff: '#E0DBEA',
  },
  forest: {
    label: 'Forest', dark: false,
    bg: '#F5F7F3', card: '#FFFFFF', ink: '#15200F', soft: '#5C6857', faint: '#929E8C', line: '#E3E9DE',
    brand: '#2F7D32', brandDark: '#235F26', brandSoft: '#E7F3E6', grad: ['#235F26', '#2F7D32', '#8BB43A'],
    accent: '#B3261E', accentSoft: '#FBE9E7', green: '#2F7D32', greenSoft: '#E7F3E6', star: '#F2A93B', starOff: '#DCE3D7',
  },
  midnight: {
    label: 'Midnight', dark: true,
    bg: '#111318', card: '#1B1E25', ink: '#F2F3F5', soft: '#A9AFBB', faint: '#737A88', line: '#2A2E37',
    brand: '#FF7A45', brandDark: '#E2622F', brandSoft: '#3A2219', grad: ['#E0362B', '#F07A2A', '#F8B62D'],
    accent: '#FF6B81', accentSoft: '#3A1D25', green: '#4CC38A', greenSoft: '#18301F', star: '#F5B83A', starOff: '#3A3F4A',
  },
};

export const C = { ...THEMES.sunset };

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

// Icons are decoration by default, so screen readers skip them (the text next to
// them says what they mean). Give a "label" when an icon is shown on its own.
export function Icon({ name, size = 20, color = C.ink, style, label }) {
  if (label) return <Ionicons name={name} size={size} color={color} style={style} accessible accessibilityRole="image" accessibilityLabel={label} />;
  return <Ionicons name={name} size={size} color={color} style={style} accessible={false} importantForAccessibility="no" accessibilityElementsHidden aria-hidden />;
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
    light: { bg: '#fff', color: C.brandDark, border: '#fff' },
    danger: { bg: C.accent, color: '#fff', border: C.accent },
    accent: { bg: C.card, color: C.brand, border: C.line },
  }[kind];
  const press = usePressScale();
  return (
    <Animated.View style={[{ transform: [{ scale: press.scale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(loading) }}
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
            accessibilityLabel={t.badge ? `${t.label}, ${t.badge} new` : t.label}
            style={s.tab}
          >
            <View style={[s.tabIcon, on && { backgroundColor: C.brandSoft }]}>
              <Icon name={on ? t.icon : `${t.icon}-outline`} size={21} color={on ? C.brand : C.faint} />
              {t.badge ? (
                <View style={s.tabBadge}>
                  <Text style={s.tabBadgeText} maxFontSizeMultiplier={1.2}>{t.badge > 9 ? '9+' : t.badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[s.tabLabel, { color: on ? C.brand : C.faint, fontWeight: on ? '700' : '500' }]} numberOfLines={1} maxFontSizeMultiplier={1.35}>
              {t.label}
            </Text>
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

export function Header({ title, onBack, subtitle, right }) {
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
          accessibilityLabel={t('Back')}
          style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6, alignSelf: 'flex-start' }}
        >
          <Icon name="chevron-back" size={20} color={C.brand} />
          <Text style={s.back}>{t('Back')}</Text>
        </Pressable>
      ) : null}
      <Text style={[s.headerTitle, right && { paddingRight: 48 }]}>{title}</Text>
      {subtitle ? <Text style={[s.body, { fontSize: 14, marginTop: 2 }]}>{subtitle}</Text> : null}
      {right ? <View style={{ position: 'absolute', right: 16, top: onBack ? 34 : 8, zIndex: 2 }}>{right}</View> : null}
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

// A colorful gradient banner (the theme's red → orange → yellow by default).
export function GradientCard({ children, style, colors }) {
  return (
    <LinearGradient colors={colors || C.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.hero, s.lift, style]}>
      <View style={s.heroShine} pointerEvents="none" />
      {children}
    </LinearGradient>
  );
}

// A card you can tap (shrinks a little while pressed).
export function PressCard({ onPress, children, style, label }) {
  const press = usePressScale();
  return (
    <Animated.View style={{ transform: [{ scale: press.scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          tap();
          onPress && onPress();
        }}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[s.card, style]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

// Stars: shows a rating, or lets you pick one when onPick is given.
export function Stars({ value = 0, size = 18, onPick, color = C.star }) {
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={t('{n} out of 5 stars', { n: value })}>
      {[1, 2, 3, 4, 5].map((n) => {
        const name = value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline';
        const star = <Icon name={name} size={size} color={value >= n - 0.5 ? color : C.starOff} />;
        return onPick ? (
          <Pressable
            key={n}
            hitSlop={6}
            onPress={() => {
              tap();
              onPick(n);
            }}
            accessibilityRole="button"
            accessibilityLabel={t('{n} stars', { n })}
            style={{ marginRight: 6 }}
          >
            {star}
          </Pressable>
        ) : (
          <View key={n} style={{ marginRight: 1 }}>
            {star}
          </View>
        );
      })}
    </View>
  );
}

// − 3 + : picks a number between min and max.
export function Stepper({ value, onChange, min, max, step = 1, label, suffix = '' }) {
  const fmt = (v) => `${Number.isInteger(v) ? v : v.toFixed(1)}${suffix}`;
  const btn = (icon, next, off, name) => (
    <Pressable
      disabled={off}
      onPress={() => {
        tap();
        onChange(Math.round(next * 2) / 2);
      }}
      accessibilityRole="button"
      accessibilityLabel={`${name} ${label || ''}`}
      style={[s.stepBtn, off && { opacity: 0.35 }]}
    >
      <Icon name={icon} size={18} color={C.brand} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {btn('remove', value - step, value - step < min, t('Less'))}
      <Text style={s.stepValue}>{fmt(value)}</Text>
      {btn('add', value + step, value + step > max, t('More'))}
    </View>
  );
}

// A settings-style row: icon, title, optional detail, and something on the right.
export function Row({ icon, title, detail, right, onPress, danger, last }) {
  const inner = (
    <View style={[s.row, last && { borderBottomWidth: 0 }]}>
      {icon ? <IconTile name={icon} size={34} bg={danger ? C.accentSoft : C.brandSoft} color={danger ? C.accent : C.brand} /> : null}
      <View style={{ flex: 1, marginLeft: icon ? 12 : 0 }}>
        <Text style={{ fontSize: 15.5, fontWeight: '600', color: danger ? C.accent : C.ink }}>{title}</Text>
        {detail ? <Text style={{ fontSize: 13, color: C.soft, marginTop: 2 }}>{detail}</Text> : null}
      </View>
      {right !== undefined ? right : onPress ? <Icon name="chevron-forward" size={18} color={C.faint} /> : null}
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => pressed && { backgroundColor: C.brandSoft }}
    >
      {inner}
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }) {
  return (
    <Switch
      value={value}
      accessibilityLabel={label}
      onValueChange={(v) => {
        tap();
        onChange(v);
      }}
      trackColor={{ true: C.brand, false: C.line }}
      thumbColor="#fff"
      activeThumbColor="#fff"
    />
  );
}

// A friendly empty screen.
export function Empty({ icon, title, text, children }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
      <IconTile name={icon} size={64} />
      <Text style={[s.h2, { textAlign: 'center', marginTop: 14, marginBottom: 6 }]}>{title}</Text>
      {text ? <Text style={[s.body, { textAlign: 'center' }]}>{text}</Text> : null}
      {children}
    </View>
  );
}

// A small yellow/red note box.
export function Note({ icon = 'information-circle', text, tone = 'info' }) {
  const look = tone === 'danger' ? { bg: C.accentSoft, color: C.accent } : tone === 'good' ? { bg: C.greenSoft, color: C.green } : { bg: C.brandSoft, color: C.brandDark };
  return (
    <View style={{ flexDirection: 'row', backgroundColor: look.bg, borderRadius: 12, padding: 12, marginBottom: 12, alignItems: 'flex-start' }}>
      <Icon name={icon} size={18} color={look.color} style={{ marginRight: 8, marginTop: 1 }} />
      <Text style={{ flex: 1, color: look.color, fontSize: 14, lineHeight: 20, fontWeight: '500' }}>{text}</Text>
    </View>
  );
}

export function ageLine(p) {
  return p.minAgeAlone > p.minAgeWithAdult
    ? `Ages ${p.minAgeWithAdult}+ with an adult · ${p.minAgeAlone}+ on your own`
    : `Ages ${p.minAgeWithAdult}+`;
}

function makeStyles() {
  return StyleSheet.create({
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
  lift: { shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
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
  tabBadge: { position: 'absolute', top: -3, right: 8, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: C.card },
  tabBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  hero: { borderRadius: 22, padding: 20, overflow: 'hidden', marginBottom: 14 },
  heroShine: { position: 'absolute', width: 220, height: 220, borderRadius: 110, right: -70, top: -90, backgroundColor: 'rgba(255,255,255,0.14)' },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  heroText: { color: 'rgba(255,255,255,0.92)', fontSize: 15, lineHeight: 21, marginTop: 6 },
  stepBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  stepValue: { minWidth: 56, textAlign: 'center', fontSize: 17, fontWeight: '800', color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  group: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden', marginBottom: 12 },
  input: { borderWidth: 1.5, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.ink, backgroundColor: C.card },
  label: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 6, marginTop: 14 },
});
}

export const s = makeStyles();

// Switch color scheme: updates C and the shared styles in place. The app then
// redraws the screen so every color updates.
export function applyTheme(name) {
  Object.assign(C, THEMES[name] || THEMES.sunset);
  Object.assign(s, makeStyles());
}
