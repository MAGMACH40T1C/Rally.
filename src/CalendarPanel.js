// CalendarPanel.js — a month calendar of upcoming sponsor events.
// Days with events get a dot (and a number); tap a day to see its events and spots left.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Badge, C, Icon, IconText, s } from './ui';
import { tap } from './feel';
import { ListingCard, localDay } from './Listings';
import { t } from './i18n';

const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export default function CalendarPanel({ listings, onOpen }) {
  const today = localDay(0);
  const [ty, tm] = today.split('-').map(Number);
  const [month, setMonth] = useState({ y: ty, m: tm - 1 });
  const [picked, setPicked] = useState(today);
  const byDay = {};
  for (const l of listings) (byDay[l.date] = byDay[l.date] || []).push(l);

  const first = new Date(month.y, month.m, 1);
  const daysIn = new Date(month.y, month.m + 1, 0).getDate();
  const lead = first.getDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const title = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, i + 1).toLocaleDateString(undefined, { weekday: 'narrow' })); // Feb 1 2026 is a Sunday
  const canBack = month.y > ty || (month.y === ty && month.m > tm - 1);
  const shift = (n) => {
    tap();
    const d = new Date(month.y, month.m + n, 1);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const dayList = byDay[picked] || [];
  const monthCount = Object.keys(byDay).filter((d) => d.startsWith(iso(month.y, month.m, 1).slice(0, 7))).reduce((n, d) => n + byDay[d].length, 0);

  return (
    <View>
      <View style={[s.card, { paddingBottom: 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Pressable onPress={() => canBack && shift(-1)} disabled={!canBack} accessibilityRole="button" accessibilityLabel={t('Previous month')} hitSlop={8} style={{ opacity: canBack ? 1 : 0.3, padding: 4 }}>
            <Icon name="chevron-back" size={22} color={C.brand} />
          </Pressable>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: C.ink }}>{title}</Text>
            <Text style={{ fontSize: 12, color: C.soft }}>{t('{n} events', { n: monthCount })}</Text>
          </View>
          <Pressable onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel={t('Next month')} hitSlop={8} style={{ padding: 4 }}>
            <Icon name="chevron-forward" size={22} color={C.brand} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {weekdays.map((w, i) => (
            <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: C.faint }}>
              {w}
            </Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 46 }} />;
            const key = iso(month.y, month.m, d);
            const n = (byDay[key] || []).length;
            const past = key < today;
            const on = key === picked;
            const isToday = key === today;
            return (
              <Pressable
                key={i}
                onPress={() => {
                  tap();
                  setPicked(key);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${new Date(month.y, month.m, d).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: ${t('{n} events', { n })}`}
                style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.brand : isToday ? C.brandSoft : 'transparent' }}>
                  <Text style={{ fontSize: 15, fontWeight: n ? '800' : '500', color: on ? '#fff' : past ? C.faint : C.ink }}>{d}</Text>
                  {n ? <View style={{ position: 'absolute', bottom: 3, flexDirection: 'row' }}>{Array.from({ length: Math.min(n, 3) }).map((_, k) => <View key={k} style={{ width: 4, height: 4, borderRadius: 2, marginHorizontal: 1, backgroundColor: on ? '#fff' : C.brand }} />)}</View> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Text style={[s.section, { marginTop: 4, marginBottom: 10 }]}>
        {new Date(`${picked}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      </Text>
      {dayList.length === 0 ? <IconText icon="calendar-clear-outline" text={t('No events this day. Days with dots have events.')} style={{ marginBottom: 12 }} /> : null}
      {dayList.map((l, i) => {
        const left = Math.max(0, l.spots - (l.taken || 0));
        return (
          <ListingCard
            key={l.id}
            l={l}
            index={i}
            onPress={() => onOpen(l)}
            right={<Badge text={left ? t('{n} left', { n: left }) : t('Full')} color={left ? C.green : C.accent} bg={left ? C.greenSoft : C.accentSoft} />}
          />
        );
      })}
    </View>
  );
}
