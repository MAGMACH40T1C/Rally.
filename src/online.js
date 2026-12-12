// online.js — knows if the phone is online, so Rally can say "You're offline"
// instead of showing confusing errors.
import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { t } from './i18n';

let online = true;
const listeners = new Set();

// Only "is there a network?" — not extra test requests to Google, which some
// school networks block (that would wrongly say "offline").
NetInfo.configure({ reachabilityShouldRun: () => false, useNativeReachability: false });

NetInfo.addEventListener((state) => {
  const now = state.isConnected !== false;
  if (now !== online) {
    online = now;
    listeners.forEach((fn) => fn(now));
  }
});

export const isOffline = () => !online;
export const OFFLINE_MESSAGE = 'You’re offline. Check your Wi-Fi or mobile data, then try again.';
export const offlineMessage = () => t(OFFLINE_MESSAGE);

// React hook: true while online. onChange(isOnline) runs when it changes.
export function useOnline(onChange) {
  const [state, setState] = useState(online);
  useEffect(() => {
    const fn = (v) => {
      setState(v);
      if (onChange) onChange(v);
    };
    listeners.add(fn);
    NetInfo.fetch().then((s) => fn(s.isConnected !== false)).catch(() => {});
    return () => listeners.delete(fn);
  }, []);
  return state;
}
