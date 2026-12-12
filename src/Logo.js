// Logo.js — the Rally app icon, drawn in the current color scheme, so it
// changes when you pick new colors in Settings. On the website it also updates
// the browser tab's icon.
import { Platform, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from './ui';

export default function Logo({ size = 40, border = false, style, colors }) {
  return (
    <LinearGradient
      colors={colors || C.grad}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        { width: size, height: size, borderRadius: size * 0.27, alignItems: 'center', justifyContent: 'center' },
        border && { borderWidth: Math.max(2, size * 0.03), borderColor: 'rgba(255,255,255,0.6)' },
        style,
      ]}
      accessibilityLabel="Rally"
    >
      <View style={{ position: 'absolute', width: size * 0.9, height: size * 0.9, borderRadius: size * 0.45, right: -size * 0.3, top: -size * 0.35, backgroundColor: 'rgba(255,255,255,0.14)' }} />
      <Text style={{ color: '#fff', fontSize: size * 0.58, fontWeight: '900', letterSpacing: -size * 0.02, marginTop: -size * 0.02 }}>R</Text>
    </LinearGradient>
  );
}

// Website only: draw the icon in the current colors for the browser tab.
export function updateWebIcon() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  try {
    const n = 64;
    const canvas = document.createElement('canvas');
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, n, n);
    C.grad.forEach((c, i) => g.addColorStop(i / (C.grad.length - 1), c));
    ctx.fillStyle = g;
    const r = 17;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(n, 0, n, n, r);
    ctx.arcTo(n, n, 0, n, r);
    ctx.arcTo(0, n, 0, 0, r);
    ctx.arcTo(0, 0, n, 0, r);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '900 40px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('R', n / 2, n / 2 + 2);
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = canvas.toDataURL('image/png');
    let meta = document.querySelector("meta[name='theme-color']");
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = C.brand;
  } catch {
    // the tab icon is just a nice extra
  }
}
