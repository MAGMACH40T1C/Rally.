// Listings.js — volunteer opportunities posted by sponsors (checked for safety by AI).
import { Text, View } from 'react-native';
import { Badge, C, Icon, IconText, IconTile, KIND_ICONS, PressCard, s } from './ui';
import { FadeIn } from './feel';
import { getPlace } from './data/places';
import { t } from './i18n';

export const categoryName = (id) => (id === 'other' ? t('Other') : t(getPlace(id)?.short || 'Other'));
export const categoryIcon = (id) => KIND_ICONS[id] || 'hand-left-outline';

// A date (YYYY-MM-DD) in the person's own time zone, some days from today.
export function localDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Date filters for sponsor posts: 'all', 'today', 'weekend', 'week', or a YYYY-MM-DD day.
export function weekendDays() {
  const d = new Date();
  const dow = d.getDay(); // 0 = Sunday
  if (dow === 0) return [localDay(0)];
  const toSat = 6 - dow;
  return [localDay(toSat), localDay(toSat + 1)];
}
export function matchesWhen(l, when) {
  if (!when || when === 'all') return true;
  if (when === 'today') return l.date === localDay(0);
  if (when === 'weekend') return weekendDays().includes(l.date);
  if (when === 'week') return l.date >= localDay(0) && l.date <= localDay(6);
  return l.date === when;
}

export function niceDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((date - today) / 86400000);
  if (days === 0) return t('Today');
  if (days === 1) return t('Tomorrow');
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export const hoursText = (l) => (l.hoursMin === l.hoursMax ? t('{n} hours', { n: l.hoursMin }) : t('{a}–{b} hours', { a: l.hoursMin, b: l.hoursMax }));
export const agesText = (l) => (l.ageMax >= 99 ? t('Ages {n}+', { n: l.ageMin }) : t('Ages {a}–{b}', { a: l.ageMin, b: l.ageMax }));

export function ListingCard({ l, onPress, index = 0, right }) {
  const left = Math.max(0, l.spots - (l.taken || 0));
  return (
    <FadeIn index={index}>
      <PressCard onPress={onPress} label={l.title}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <IconTile name={categoryIcon(l.category)} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
              <Badge text={l.verified ? t('Verified sponsor') : t('Sponsor post')} icon="shield-checkmark" color={C.green} bg={C.greenSoft} />
              {l.signedUp ? <View style={{ marginLeft: 6 }}><Badge text={t('Signed up')} icon="checkmark" /></View> : null}
            </View>
            <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }} numberOfLines={2}>
              {l.title}
            </Text>
            <Text style={{ fontSize: 13, color: C.soft, marginTop: 2 }} numberOfLines={1}>
              {l.org}
              {l.miles != null ? ` · ${l.miles} mi` : ''}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
              <IconText icon="calendar-outline" text={niceDate(l.date)} size={12.5} style={{ marginRight: 12, marginBottom: 4 }} />
              <IconText icon="time-outline" text={hoursText(l)} size={12.5} style={{ marginRight: 12, marginBottom: 4 }} />
              <IconText icon="people-outline" text={agesText(l)} size={12.5} style={{ marginRight: 12, marginBottom: 4 }} />
              {l.taken != null ? <IconText icon="hand-left-outline" text={t('{n} spots left', { n: left })} size={12.5} color={left ? C.soft : C.accent} style={{ marginBottom: 4 }} /> : null}
            </View>
          </View>
          {right || <Icon name="chevron-forward" size={18} color={C.faint} style={{ marginTop: 12 }} />}
        </View>
      </PressCard>
    </FadeIn>
  );
}

// "What you'll get" facts block.
export function Facts({ l }) {
  const items = [
    ['calendar', t('When'), `${niceDate(l.date)} · ${l.time}`],
    ['location', t('Where'), [l.place?.name, l.address].filter(Boolean).join(' · ')],
    ['time', t('Hours you get'), hoursText(l)],
    ['people', t('Who can come'), agesText(l)],
    ['hand-left', t('Spots'), l.taken != null ? t('{a} of {b} taken', { a: l.taken, b: l.spots }) : String(l.spots)],
    ...(l.bring ? [['bag-handle', t('Bring'), l.bring]] : []),
    ...(l.supervised ? [['shield-checkmark', t('Supervision'), t('An adult supervisor is on site')]] : []),
  ];
  return (
    <View style={s.group}>
      {items.map(([icon, label, value], i) => (
        <View key={label} style={[s.row, i === items.length - 1 && { borderBottomWidth: 0 }]}>
          <Icon name={`${icon}-outline`} size={19} color={C.brand} style={{ width: 26 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: C.faint, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Text>
            <Text style={{ fontSize: 15, color: C.ink, marginTop: 2 }}>{value}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
