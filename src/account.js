// account.js — the app side of Rally accounts (see lib/accounts.js on the server).
// Only sends the device's random code (never a name, email or phone number).
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { serverUrl } from './askAI';
import { deviceId } from './mine';
import { t } from './i18n';
import { isOffline, offlineMessage } from './online';

export const ACCOUNT_MESSAGES = {
  not_set_up: 'Accounts aren’t turned on yet: the Rally database isn’t connected. (Vercel → Storage → Upstash → Connect.)',
  unavailable: 'Couldn’t reach Rally right now. Check your internet (and that the Rally AI helper is running), then try again.',
};

// Sends one request. Always resolves to an object with a "status".
export async function accountCall(action, extra = {}, timeoutMs = 60000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(serverUrl('account'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ action, device: await deviceId(), ...extra }),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.status) return { status: 'unavailable', message: t(ACCOUNT_MESSAGES.unavailable) };
    if (data.status === 'not_set_up') return { ...data, message: t(ACCOUNT_MESSAGES.not_set_up) };
    if (data.status === 'unavailable' && !data.message) return { ...data, message: t(ACCOUNT_MESSAGES.unavailable) };
    return data;
  } catch {
    if (isOffline()) return { status: 'offline', message: offlineMessage() };
    return { status: 'unavailable', message: t(ACCOUNT_MESSAGES.unavailable) };
  } finally {
    clearTimeout(timer);
  }
}

// Lets the person pick (or take) a picture, then shrinks it.
// Returns a "data:image/jpeg;base64,..." string, or null if they canceled.
export async function pickPicture({ camera = false, width = 256, quality = 0.7, square = false } = {}) {
  const options = { mediaTypes: ['images'], quality: 1, allowsEditing: square, aspect: square ? [1, 1] : undefined };
  let result;
  if (camera) {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error(t('Rally needs camera permission to take the picture.'));
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(options);
  }
  if (result.canceled || !result.assets || !result.assets[0]) return null;
  const asset = result.assets[0];
  const actions = asset.width && asset.width <= width ? [] : [{ resize: { width } }];
  const small = await manipulateAsync(asset.uri, actions, { compress: quality, format: SaveFormat.JPEG, base64: true });
  return `data:image/jpeg;base64,${small.base64}`;
}
