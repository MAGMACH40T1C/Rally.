// settings.js — the person's settings, saved on this device only.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyTheme } from './ui';
import { setFeel } from './feel';
import { setLanguage } from './i18n';
import { updateWebIcon } from './Logo';

const KEY = 'rally.settings.v1';

export const DEFAULT_SETTINGS = {
  theme: 'sunset', // red, orange and yellow
  language: 'en', // 'en' or 'es'
  radius: 10, // miles, 3–20
  reduceMotion: false,
  haptics: true,
  reminders: true,
};

export const RADIUS_CHOICES = [3, 5, 8, 10, 15, 20];

// Makes the settings take effect everywhere in the app.
export function applySettings(s) {
  applyTheme(s.theme);
  setFeel({ haptics: s.haptics, reduceMotion: s.reduceMotion });
  setLanguage(s.language);
  updateWebIcon(); // the browser tab icon follows the colors too
}

export async function loadSettings() {
  try {
    const t = await AsyncStorage.getItem(KEY);
    return { ...DEFAULT_SETTINGS, ...(t ? JSON.parse(t) : {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s) {
  AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
}
