// reminders.js — reminders for volunteer days the student signed up for.
//  • Phones (Expo Go / app): notifications the day before (6 PM) and 1 hour before.
//  • Everywhere: "Add to Google Calendar", and an .ics calendar file on the web
//    (works with Apple Calendar and Outlook). Calendars send their own reminders.
import { Platform } from 'react-native';

const onPhone = Platform.OS === 'ios' || Platform.OS === 'android';
let N = null;
function notifications() {
  if (!onPhone) return null;
  if (!N) {
    N = require('expo-notifications');
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
  }
  return N;
}

export function formatWhen(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `${day} · ${time}`;
}

// Returns notification ids, or [] if reminders aren't possible here.
export async function scheduleReminders(event) {
  const Notifications = notifications();
  if (!Notifications) return [];
  try {
    const perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return [];
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', { name: 'Volunteer reminders', importance: Notifications.AndroidImportance.HIGH });
    }
    const start = new Date(event.start);
    const dayBefore = new Date(start);
    dayBefore.setDate(dayBefore.getDate() - 1);
    dayBefore.setHours(18, 0, 0, 0);
    const hourBefore = new Date(start.getTime() - 60 * 60 * 1000);
    const ids = [];
    for (const [when, body] of [
      [dayBefore, `Tomorrow: volunteering at ${event.name} (${formatWhen(event.start)}). Make sure a trusted adult knows!`],
      [hourBefore, `In 1 hour: volunteering at ${event.name}. Have fun, and bring a trusted adult!`],
    ]) {
      if (when.getTime() > Date.now() + 30000) {
        ids.push(
          await Notifications.scheduleNotificationAsync({
            content: { title: 'Rally. reminder 🙌', body },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'reminders' },
          })
        );
      }
    }
    return ids;
  } catch {
    return [];
  }
}

export async function cancelReminders(ids) {
  const Notifications = notifications();
  if (!Notifications || !ids) return;
  for (const id of ids) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleCalendarUrl(event) {
  const start = new Date(event.start);
  const end = new Date(start.getTime() + event.hours * 3600000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Volunteering at ${event.name}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: `${event.link ? event.link + '\n' : ''}Bring a trusted adult. Found on Rally.`,
    location: event.address || event.name,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Web only: downloads a calendar file with a reminder the day before and 1 hour before.
export function downloadIcs(event) {
  if (Platform.OS !== 'web') return false;
  const start = new Date(event.start);
  const end = new Date(start.getTime() + event.hours * 3600000);
  const esc = (t) => String(t || '').replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rally.//Volunteer//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@rally`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc('Volunteering at ' + event.name)}`,
    `LOCATION:${esc(event.address || event.name)}`,
    `DESCRIPTION:${esc((event.link ? event.link + '\n' : '') + 'Bring a trusted adult. Found on Rally.')}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Volunteering tomorrow', 'END:VALARM',
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Volunteering in 1 hour', 'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `rally-${event.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

export function upcoming(events) {
  const now = Date.now();
  return [...(events || [])].filter((e) => new Date(e.start).getTime() + e.hours * 3600000 > now).sort((a, b) => new Date(a.start) - new Date(b.start));
}
