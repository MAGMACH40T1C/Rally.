import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Chip, Header, Icon, IconText, IconTile, KIND_ICONS, ageLine, s } from '../ui';
import { ListingCard } from '../Listings';
import { t } from '../i18n';
import { PLACES } from '../data/places';
import { AGE_GROUPS } from '../data/checklist';
import { nearText } from '../data/profile';
import RealPlaces, { NearbyStatus } from '../RealPlaces';

// Age filter: shows only kinds of places that take volunteers this age (with a trusted adult).
// Students: an age filter (up to 17). Adults: every kind of place (18+).
export default function BrowseScreen({ location, nearby, openPlace, goBack, ageFilter, setAgeFilter, role, listings, openListing, radius }) {
  const adult = role === 'adult';
  const group = adult ? null : AGE_GROUPS.find((g) => g.id === ageFilter);
  const shown = group ? PLACES.filter((p) => p.minAgeWithAdult <= group.maxAge) : PLACES;
  const posts = (listings && listings.listings) || [];
  return (
    <View style={s.screen}>
      <Header title={t('Places {near}', { near: nearText(location) })} subtitle={t('Within {n} miles · change in Settings', { n: radius })} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={[s.section, { marginBottom: 10 }]}>{t('Posted by sponsors')}</Text>
        {posts.length === 0 ? (
          <IconText icon="megaphone-outline" text={listings && listings.status === 'ok' ? (adult ? t('No sponsor posts for adults nearby yet.') : t('No sponsor posts for your age nearby yet.')) : listings?.message || t('Loading...')} style={{ marginBottom: 14 }} />
        ) : null}
        {posts.map((l, i) => (
          <ListingCard key={l.id} l={l} index={i} onPress={() => openListing(l)} />
        ))}
        <Text style={[s.section, { marginTop: 10, marginBottom: 10 }]}>{t('Trusted kinds of places')}</Text>
        {!adult ? (
          <>
            <View style={s.chips}>
              <Chip label={t('All ages')} selected={!group} onPress={() => setAgeFilter(null)} />
              {AGE_GROUPS.map((g) => (
                <Chip key={g.id} label={g.label} selected={ageFilter === g.id} onPress={() => setAgeFilter(g.id)} />
              ))}
            </View>
            <Text style={[s.body, { fontSize: 13, marginBottom: 12 }]}>
              {group
                ? t('{a} of {b} kinds of places take volunteers ages {g} (with a trusted adult).', { a: shown.length, b: PLACES.length, g: group.label })
                : t('Showing all {n} kinds of places.', { n: PLACES.length })}
            </Text>
          </>
        ) : (
          <Text style={[s.body, { fontSize: 13, marginBottom: 12 }]}>{t('All {n} kinds of places welcome adult volunteers.', { n: PLACES.length })}</Text>
        )}
        <NearbyStatus nearby={nearby} boxed />
        {shown.map((p) => (
          <Pressable key={p.id} onPress={() => openPlace(p.id)} style={s.card} accessibilityRole="button">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IconTile name={KIND_ICONS[p.id]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{p.name}</Text>
                <Text style={[s.body, { fontSize: 13, marginTop: 1 }]}>{adult ? t('Adults welcome · {a}–{b} hours per visit', { a: p.hoursMin, b: p.hoursMax }) : `${ageLine(p)} · ${p.hoursMin}–${p.hoursMax} h`}</Text>
              </View>
              <Icon name="chevron-forward" size={18} color={C.faint} />
            </View>
            <RealPlaces nearby={nearby} type={p.id} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
