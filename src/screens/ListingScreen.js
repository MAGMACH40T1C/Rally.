// A sponsor's volunteer opportunity: details, sign up, and (after your hours are
// added) rate the event — the "mutual" part of ratings.
import { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { Badge, Button, C, GradientCard, Header, IconText, Note, Stars, s } from '../ui';
import { FadeIn, success, warn } from '../feel';
import { accountCall } from '../account';
import { Facts, agesText, categoryName } from '../Listings';
import { t } from '../i18n';
import { ReportSponsorModal } from './TrustScreens';

export default function ListingScreen({ listing, role, goBack, onChanged, go }) {
  const [l, setL] = useState(listing);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [reporting, setReporting] = useState(false);
  const left = Math.max(0, l.spots - (l.taken || 0));

  async function run(action, extra, okText) {
    setBusy(action);
    setMsg(null);
    const r = await accountCall(action, { id: l.id, ...extra });
    setBusy('');
    if (r.status === 'ok') {
      success();
      if (okText) setMsg({ tone: 'good', text: okText });
      onChanged && onChanged();
      return r;
    }
    warn();
    setMsg({ tone: 'danger', text: r.message || t('Something went wrong. Please try again.') });
    return null;
  }

  const mapUrl = l.place ? `https://www.openstreetmap.org/?mlat=${l.place.lat}&mlon=${l.place.lon}#map=17/${l.place.lat}/${l.place.lon}` : null;
  const done = l.confirmedHours != null;

  return (
    <View style={s.screen}>
      <Header title={t('Opportunity')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <FadeIn>
          <GradientCard>
            <Badge text={categoryName(l.category)} color="#fff" bg="rgba(255,255,255,0.22)" icon="pricetag" />
            <Text style={s.heroTitle}>{l.title}</Text>
            <Text style={s.heroText}>
              {t('by {org}', { org: l.org })} · {agesText(l)}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <IconText icon="shield-checkmark" text={l.orgDomain ? t('Verified organization · {d}', { d: l.orgDomain }) : t('Verified organization')} color="#fff" bold size={13} />
            </View>
          </GradientCard>
        </FadeIn>

        <FadeIn index={1}>
          <Text style={[s.body, { color: C.ink, marginBottom: 14 }]}>{l.description}</Text>
          <Facts l={l} />
          {mapUrl ? <Button title={t('Open in map')} icon="map-outline" kind="secondary" onPress={() => Linking.openURL(mapUrl).catch(() => {})} style={{ marginTop: 0, marginBottom: 12 }} /> : null}
        </FadeIn>

        <FadeIn index={2}>
          {role === 'student' ? <Note icon="people" text={t('Go with a trusted adult, or tell one where you’ll be. Never share your phone number or address with anyone.')} /> : null}
          {msg ? <Note tone={msg.tone} icon={msg.tone === 'good' ? 'checkmark-circle' : 'alert-circle'} text={msg.text} /> : null}

          {!l.signedUp ? (
            <Button
              title={left ? t('Sign up') : t('No spots left')}
              icon="hand-left"
              disabled={!left || busy !== ''}
              loading={busy === 'signup'}
              onPress={async () => {
                if (await run('signup', {}, t('You’re signed up! Check your Inbox for the details.'))) setL({ ...l, signedUp: true, taken: (l.taken || 0) + 1 });
              }}
            />
          ) : (
            <>
              <View style={[s.card, { backgroundColor: C.greenSoft, borderColor: C.greenSoft }]}>
                <IconText icon="checkmark-circle" text={done ? t('{n} hours added to your tracker', { n: l.confirmedHours }) : t('You’re signed up')} color={C.green} bold />
                {!done ? <Text style={[s.body, { fontSize: 14, marginTop: 4 }]}>{t('After you help, the sponsor confirms your hours, or you can scan your signed hours sheet.')}</Text> : null}
              </View>
              {!done ? (
                <>
                  <Button title={t('Scan my hours sheet')} icon="scan" onPress={() => go('log-hours', { listingId: l.id })} />
                  <Button
                    title={t('Cancel sign-up')}
                    kind="secondary"
                    icon="close"
                    loading={busy === 'cancel-signup'}
                    disabled={busy !== ''}
                    onPress={async () => {
                      if (await run('cancel-signup', {}, t('Sign-up canceled.'))) setL({ ...l, signedUp: false, taken: Math.max(0, (l.taken || 1) - 1) });
                    }}
                  />
                </>
              ) : (
                <View style={s.card}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{l.iRated ? t('You rated this event') : t('How was it? Rate the event')}</Text>
                  <Text style={[s.body, { fontSize: 13, marginBottom: 10 }]}>{t('Your stars help other volunteers. Sponsors only see the stars.')}</Text>
                  <Stars
                    value={l.iRated || 0}
                    size={30}
                    onPick={
                      l.iRated
                        ? undefined
                        : async (n) => {
                            if (await run('rate-sponsor', { stars: n }, t('Thanks for rating!'))) setL({ ...l, iRated: n });
                          }
                    }
                  />
                </View>
              )}
            </>
          )}
          <Button title={t('Report this sponsor')} kind="ghost" icon="flag-outline" disabled={busy !== ''} onPress={() => setReporting(true)} />
          <ReportSponsorModal
            listing={l}
            visible={reporting}
            onClose={() => setReporting(false)}
            onReported={() => {
              setReporting(false);
              setMsg({ tone: 'good', text: t('Thanks for telling us. Rally.’s support team will check this sponsor.') });
            }}
          />
        </FadeIn>
      </ScrollView>
    </View>
  );
}
