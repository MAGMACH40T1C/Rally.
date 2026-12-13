// push.js — phone push notifications from Rally's server (hours confirmed,
// ratings, new sign-ups, new posts near you). Uses Expo's free push service.
//
// They need: a real phone, permission, and the app's EAS project id
// (made by running `eas init`, which writes it into app.json). Push works in
// the App Store / Google Play version and in development builds. (Expo Go on
// Android can't receive push notifications.)
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { accountCall } from './account';
import { t } from './i18n';

const projectId = () => (Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.eas && Constants.expoConfig.extra.eas.projectId) || (Constants.easConfig && Constants.easConfig.projectId) || '';

// null = can be used; otherwise a sentence saying why not.
export function pushProblem() {
  if (Platform.OS === 'web') return t('Push notifications work in the phone app, not on the website.');
  if (!Device.isDevice) return t('Push notifications need a real phone.');
  if (!projectId()) return t('Push notifications start working in the App Store / Google Play version of Rally.');
  return null;
}

async function getToken() {
  const problem = pushProblem();
  if (problem) throw new Error(problem);
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Rally', importance: Notifications.AndroidImportance.DEFAULT });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') throw new Error(t('Notifications are turned off for Rally in your phone’s settings.'));
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId: projectId() })).data;
  } catch {
    throw new Error(t('This version of the app can’t get push notifications. They’ll work in the store version.'));
  }
}

// Returns the server's answer ({ status, account } or { status, message }).
export async function turnOnPush({ newPosts, location, radius }) {
  let token;
  try {
    token = await getToken();
  } catch (e) {
    return { status: 'error', message: e.message };
  }
  return accountCall('push-register', { token, newPosts: Boolean(newPosts), location, radius });
}

export function turnOffPush() {
  return accountCall('push-unregister');
}

// When someone taps a notification: { screen: 'inbox' } or { screen: 'listing', id }.
export function onNotificationTap(fn) {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const data = (r && r.notification && r.notification.request && r.notification.request.content && r.notification.request.content.data) || {};
    if (data.screen) fn(data);
  });
  return () => sub.remove();
}
