// Avatar.js — a profile picture inside its frame.
// Frames get fancier with each level: bronze → silver → gold → stars → gems →
// diamonds → a crown → spinning rainbow rings → a golden laurel at Level 20.
import { Animated, Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C, Icon } from './ui';
import { useLoop } from './feel';
import { LEVEL_FRAMES, SPECIAL_FRAMES } from '../lib/progress';
import { t } from './i18n';

// Built-in pictures (no photo needed).
export const PRESET_AVATARS = [
  { id: 'paw', icon: 'paw', colors: ['#F8B62D', '#F07A2A'] },
  { id: 'leaf', icon: 'leaf', colors: ['#7BD389', '#2E7D4F'] },
  { id: 'book', icon: 'book', colors: ['#7FB2FF', '#1F5FD1'] },
  { id: 'music', icon: 'musical-notes', colors: ['#D49BFF', '#6D3FD1'] },
  { id: 'basketball', icon: 'basketball', colors: ['#FFB27A', '#E14D2A'] },
  { id: 'rocket', icon: 'rocket', colors: ['#9FE7FF', '#0E6B68'] },
  { id: 'heart', icon: 'heart', colors: ['#FF9AA8', '#D7263D'] },
  { id: 'planet', icon: 'planet', colors: ['#B3A6FF', '#3A2C8F'] },
  { id: 'flower', icon: 'flower', colors: ['#FFC6E0', '#C2417A'] },
  { id: 'game', icon: 'game-controller', colors: ['#A0E9C5', '#177245'] },
  { id: 'sunny', icon: 'sunny', colors: ['#FFE08A', '#F5A90A'] },
  { id: 'fish', icon: 'fish', colors: ['#8FD8FF', '#1A73B8'] },
];

export function frameFor(level, special) {
  if (special && special !== 'level' && SPECIAL_FRAMES[special]) return SPECIAL_FRAMES[special];
  return LEVEL_FRAMES[Math.max(1, Math.min(20, level || 1))];
}

function Picture({ avatar, size, nickname }) {
  if (avatar && avatar.startsWith('data:image')) {
    return <Image source={{ uri: avatar }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel={t('Profile picture')} />;
  }
  const preset = avatar && avatar.startsWith('preset:') && PRESET_AVATARS.find((p) => p.id === avatar.slice(7));
  if (preset) {
    return (
      <LinearGradient colors={preset.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={preset.icon} size={size * 0.48} color="#fff" />
      </LinearGradient>
    );
  }
  // No picture yet: the first letter of the nickname.
  return (
    <LinearGradient colors={C.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontSize: size * 0.42, fontWeight: '800' }}>{(nickname || '?').slice(0, 1).toUpperCase()}</Text>
    </LinearGradient>
  );
}

// Small decorations placed around the ring (stars, diamonds, sparkles...).
function Decorations({ deco, size, outer }) {
  if (!deco) return null;
  const items = [];
  const r = outer / 2;
  // Spread them over the top half, like a tiara.
  for (let i = 0; i < deco.count; i++) {
    const angle = deco.count === 1 ? -90 : -160 + (140 * i) / (deco.count - 1);
    const a = (angle * Math.PI) / 180;
    const s = Math.max(10, size * (deco.count > 5 ? 0.13 : 0.16));
    items.push(
      <View key={i} style={{ position: 'absolute', left: r + r * Math.cos(a) - s / 2, top: r + r * Math.sin(a) - s / 2 }}>
        <Icon name={deco.icon} size={s} color={deco.color} style={{ textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 2 }} />
      </View>
    );
  }
  return items;
}

// size: the picture's size. level: 1–20. frame: 'level' or a special frame id.
export default function Avatar({ avatar, nickname, level = 1, frame = 'level', size = 72, showLevel = true }) {
  const f = frameFor(level, frame);
  const spin = useLoop(f.spin ? 6000 : 4000, Boolean(f.spin || f.orbit));
  const glow = useLoop(2400, Boolean(f.glow));
  const ring = f.ring ? Math.max(3, Math.round(size * (f.double ? 0.09 : 0.065))) : 0;
  const outer = size + ring * 2 + (f.double ? 4 : 0);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const orbitRotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.25, 0.6, 0.25] });

  return (
    <View style={{ width: outer + 8, height: outer + 8 + (f.crown ? size * 0.16 : 0), alignItems: 'center', justifyContent: 'flex-end' }} accessibilityLabel={t('{name}, Level {n}', { name: nickname || '', n: level })}>
      <View style={{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        {f.glow ? (
          <Animated.View style={{ position: 'absolute', width: outer + 10, height: outer + 10, borderRadius: (outer + 10) / 2, backgroundColor: f.glow, opacity: glowOpacity }} />
        ) : null}
        {f.ring ? (
          <Animated.View style={{ position: 'absolute', width: outer, height: outer, transform: [{ rotate: f.spin ? rotate : '0deg' }] }}>
            <LinearGradient colors={f.ring} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: outer, height: outer, borderRadius: outer / 2 }} />
          </Animated.View>
        ) : null}
        {f.double ? <View style={{ position: 'absolute', width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, backgroundColor: C.card }} /> : null}
        {f.orbit ? (
          <Animated.View style={{ position: 'absolute', width: outer + 6, height: outer + 6, transform: [{ rotate: orbitRotate }] }}>
            <View style={{ position: 'absolute', top: -2, left: (outer + 6) / 2 - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff', shadowColor: '#fff', shadowOpacity: 1, shadowRadius: 6 }} />
          </Animated.View>
        ) : null}
        <View style={{ borderRadius: size / 2, overflow: 'hidden', borderWidth: f.ring ? 0 : 2, borderColor: C.line }}>
          <Picture avatar={avatar} size={size} nickname={nickname} />
        </View>
        <Decorations deco={f.deco} size={size} outer={outer} />
        {f.laurel ? (
          <>
            <Icon name="leaf" size={size * 0.28} color="#F2C14E" style={{ position: 'absolute', left: -size * 0.1, bottom: size * 0.05, transform: [{ rotate: '-40deg' }] }} />
            <Icon name="leaf" size={size * 0.28} color="#F2C14E" style={{ position: 'absolute', right: -size * 0.1, bottom: size * 0.05, transform: [{ rotate: '40deg' }, { scaleX: -1 }] }} />
          </>
        ) : null}
      </View>
      {f.crown ? (
        <View style={{ position: 'absolute', top: 0 }}>
          <Icon name="ribbon" size={size * 0.26} color="#F2C14E" style={{ textShadowColor: 'rgba(0,0,0,0.3)', textShadowRadius: 3 }} />
        </View>
      ) : null}
      {showLevel && level ? (
        <View style={{ position: 'absolute', bottom: 0, right: 2, minWidth: size * 0.36, paddingHorizontal: 6, height: Math.max(18, size * 0.26), borderRadius: 999, backgroundColor: C.ink, borderWidth: 2, borderColor: C.card, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: Math.max(10, size * 0.15) }}>{`Lv ${level}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

// The level pill shown next to names (public).
export function LevelPill({ level }) {
  if (!level) return null;
  const f = LEVEL_FRAMES[level];
  const colors = f.ring ? [f.ring[0], f.ring[f.ring.length > 2 ? 1 : 0]] : [C.faint, C.soft];
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8, flexDirection: 'row', alignItems: 'center' }}>
      <Icon name="trending-up" size={12} color="#fff" style={{ marginRight: 3 }} />
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{t('Level {n}', { n: level })}</Text>
    </LinearGradient>
  );
}

// A tag like "Super Rally", shown in gold. locked: greyed out with a lock.
export const GOLD = ['#A87408', '#E9B23C', '#FFE08A', '#E9B23C'];
export function TagPill({ tag, locked = false, size = 'normal' }) {
  if (!tag) return null;
  const small = size === 'small';
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Icon name={locked ? 'lock-closed' : 'pricetag'} size={small ? 11 : 13} color={locked ? C.faint : '#5A3A00'} style={{ marginRight: 4 }} />
      <Text style={{ color: locked ? C.faint : '#4A2F00', fontWeight: '900', fontSize: small ? 11.5 : 13, letterSpacing: 0.2 }} numberOfLines={1}>
        {tag}
      </Text>
    </View>
  );
  const box = { borderRadius: 999, paddingHorizontal: small ? 8 : 12, paddingVertical: small ? 3 : 5, alignSelf: 'flex-start' };
  if (locked) return <View style={[box, { backgroundColor: C.line, borderWidth: 1, borderColor: C.line }]}>{inner}</View>;
  return (
    <LinearGradient colors={GOLD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[box, { borderWidth: 1, borderColor: '#FFF1BF', shadowColor: '#B8860B', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }]} accessibilityLabel={t('Tag: {tag}', { tag })}>
      {inner}
    </LinearGradient>
  );
}
