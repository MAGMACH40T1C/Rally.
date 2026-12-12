import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Chip, Empty, Header, Icon, IconText, IconTile, KIND_ICONS, Note, ageLine, s } from '../ui';
import { ListingCard, localDay, matchesWhen, niceDate } from '../Listings';
import { tap } from '../feel';
import { t } from '../i18n';
import { PLACES } from '../data/places';
import { AGE_GROUPS } from '../data/checklist';
import { nearText } from '../data/profile';
import RealPlaces, { NearbyStatus } from '../RealPlaces';

// Age filter: shows only kinds of places that take volunteers this age (with a trusted adult).
// Students: an age filter (up to 17). Adults: every kind of place (18+).
export default function BrowseScreen({ location, nearby, openPlace, goBack, ageFilter, setAgeFilter, role, listings, openListing, radius, openSettings }) {
  const adult = role === 'adult';
  const group = adult ? null : AGE_GROUPS.find((g) => g.id === ageFilter);
  const shown = group ? PLACES.filter((p) => p.minAgeWithAdult <= group.maxAge) : PLACES;
  const allPosts = (listings && listings.listings) || [];
  const [when, setWhen] = useState('all');
  const posts = allPosts.filter((l) => matchesWhen(l, when));
  const days = Array.from({ length: 21 }, (_, i) => localDay(i));
  const countOn = (d) => allPosts.filter((l) => l.date === d).length;
  const whenLabel = { today: t('today'), weekend: t('this weekend'), week: t('in the next 7 days') }[when] || niceDate(when);
  return (
    <View style={s.screen}>
      <Header title={t('Places {near}', { near: nearText(location) })} subtitle={t('Within {n} miles · change in Settings', { n: radius })} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <Text style={[s.section, { marginBottom: 10 }]}>{t('Posted by sponsors')}</Text>
        {allPosts.length ? (
          <>
            <View style={s.chips}>
              <Chip label={t('All dates')} selected={when === 'all'} onPress={() => setWhen('all')} />
              <Chip label={t('Today')} selected={when === 'today'} onPress={() => setWhen('today')} />
              <Chip label={t('This weekend')} selected={when === 'weekend'} onPress={() => setWhen('weekend')} />
              <Chip label={t('Next 7 days')} selected={when === 'week'} onPress={() => setWhen('week')} />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginBottom: 12 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
              {days.map((d) => {
                const on = when === d;
                const n = countOn(d);
                const dt = new Date(`${d}T12:00:00`);
                return (
                  <Pressable
                    key={d}
                    onPress={() => {
                      tap();
                      setWhen(on ? 'all' : d);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${dt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: ${t('{n} posts', { n })}`}
                    style={{ width: 52, paddingVertical: 8, marginRight: 8, borderRadius: 14, alignItems: 'center', borderWidth: 1.5, borderColor: on ? C.brand : C.line, backgroundColor: on ? C.brand : C.card, opacity: n || on ? 1 : 0.55 }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#fff' : C.soft }}>{dt.toLocaleDateString(undefined, { weekday: 'short' })}</Text>
                    <Text style={{ fontSize: 18, fontWeight: '900', color: on ? '#fff' : C.ink }}>{dt.getDate()}</Text>
                    <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 3, backgroundColor: n ? (on ? '#fff' : C.brand) : 'transparent' }} />
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        ) : null}
        {listings && listings.status === 'ok' && allPosts.length === 0 ? (
          <Empty
            icon="megaphone-outline"
            title={t('No posts near you yet')}
            text={t('Sponsors haven’t posted anything for {who} within {n} miles. Try a bigger search radius, or check the trusted places below.', { who: adult ? t('adults') : t('your age'), n: radius })}
          >
            {radius < 20 && openSettings ? <Button title={t('Try a bigger radius')} icon="expand-outline" kind="secondary" onPress={openSettings} /> : null}
          </Empty>
        ) : null}
        {listings && listings.status === 'ok' && allPosts.length > 0 && posts.length === 0 ? (
          <Empty icon="calendar-outline" title={t('Nothing {when}', { when: whenLabel })} text={t('There are {n} other posts on other days.', { n: allPosts.length })}>
            <Button title={t('Show all dates')} icon="calendar" kind="secondary" onPress={() => setWhen('all')} />
          </Empty>
        ) : null}
        {listings && listings.status !== 'ok' && listings.status !== 'loading' ? <Note icon="cloud-offline-outline" text={listings.message || t('Couldn’t load sponsor posts.')} /> : null}
        {listings && listings.status === 'loading' ? <IconText icon="hourglass-outline" text={t('Loading...')} style={{ marginBottom: 14 }} /> : null}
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
