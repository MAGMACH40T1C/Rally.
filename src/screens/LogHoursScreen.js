// Log hours: scan a filled-out, signed hours sheet (SSL sheet). The AI checks it,
// reads the hours, and adds them (up to the place's hours range). The picture is
// not kept, and the same sheet can't be used twice.
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, Chip, GradientCard, Header, Icon, IconText, Note, Row, s } from '../ui';
import { FadeIn, success, warn } from '../feel';
import { accountCall, pickPicture } from '../account';
import { PLACES } from '../data/places';
import { categoryIcon, hoursText, niceDate } from '../Listings';
import { t } from '../i18n';

export default function LogHoursScreen({ listingId: startListing, goBack, onAccount, go }) {
  const [signups, setSignups] = useState([]);
  const [listingId, setListingId] = useState(startListing || '');
  const [place, setPlace] = useState('');
  const [kind, setKind] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(null);

  useEffect(() => {
    accountCall('my-signups').then((r) => r.status === 'ok' && setSignups(r.listings.filter((l) => l.confirmedHours == null)));
  }, []);

  const picked = signups.find((l) => l.id === listingId);
  const ready = listingId || (place.trim().length >= 2 && kind);

  async function scan(camera) {
    setMsg(null);
    let image;
    try {
      image = await pickPicture({ camera, width: 1280, quality: 0.75 });
    } catch (e) {
      setMsg(e.message);
      return;
    }
    if (!image) return;
    setBusy(true);
    const r = await accountCall('scan-sheet', listingId ? { image, listingId } : { image, place: place.trim(), kind }, 90000);
    setBusy(false);
    if (r.status === 'ok') {
      success();
      onAccount(r.account);
      setDone(r);
    } else {
      warn();
      setMsg(r.message || t('Something went wrong. Please try again.'));
    }
  }

  if (done) {
    return (
      <View style={s.screen}>
        <Header title={t('Log hours')} onBack={goBack} />
        <ScrollView contentContainerStyle={s.pad}>
          <FadeIn>
            <GradientCard style={{ alignItems: 'center', paddingVertical: 30 }}>
              <Text style={{ color: '#fff', fontSize: 54, fontWeight: '900' }}>{`+${done.added}`}</Text>
              <Text style={s.heroTitle}>{t('hours added!')}</Text>
              <Text style={[s.heroText, { textAlign: 'center' }]}>{t('Total: {n} hours · Level {l}', { n: done.account.hours, l: done.account.level })}</Text>
            </GradientCard>
            {done.note ? <Note text={done.note} /> : null}
            <Note tone="good" icon="trash-outline" text={t('Your picture was checked and then thrown away. Rally. doesn’t keep it.')} />
            <Button title={t('See my profile')} icon="person" onPress={goBack} />
            <Button
              title={t('Log more hours')}
              kind="secondary"
              icon="add"
              onPress={() => {
                setDone(null);
                setListingId('');
                setPlace('');
                setKind('');
              }}
            />
          </FadeIn>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <Header title={t('Log hours')} subtitle={t('Scan your filled-out, signed hours sheet.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn>
          <Text style={[s.section, { marginBottom: 10 }]}>{t('1. Where did you volunteer?')}</Text>
          {signups.length ? (
            <View style={s.group}>
              {signups.map((l, i) => (
                <Row
                  key={l.id}
                  icon={categoryIcon(l.category)}
                  title={l.title}
                  detail={`${niceDate(l.date)} · ${hoursText(l)}`}
                  right={<Icon name={listingId === l.id ? 'radio-button-on' : 'radio-button-off'} size={21} color={C.brand} />}
                  onPress={() => setListingId(listingId === l.id ? '' : l.id)}
                  last={i === signups.length - 1}
                />
              ))}
            </View>
          ) : null}
          {!listingId ? (
            <>
              <Text style={s.label}>{signups.length ? t('Or somewhere else') : t('Place name')}</Text>
              <TextInput
                value={place}
                onChangeText={setPlace}
                placeholder={t('Like “Central Library”')}
                placeholderTextColor={C.faint}
                maxLength={100}
                style={s.input}
                accessibilityLabel={t('Place name')}
              />
              <Text style={s.label}>{t('Kind of place')}</Text>
              <View style={s.chips}>
                {PLACES.map((p) => (
                  <Chip key={p.id} label={`${t(p.short)} (≤${p.hoursMax} h)`} selected={kind === p.id} onPress={() => setKind(p.id)} />
                ))}
                <Chip label={`${t('Other')} (≤4 h)`} selected={kind === 'other'} onPress={() => setKind('other')} />
              </View>
            </>
          ) : (
            <Note tone="good" icon="checkmark-circle" text={t('{title}: up to {n} hours', { title: picked?.title || '', n: picked?.hoursMax || '' })} />
          )}
        </FadeIn>

        <FadeIn index={1}>
          <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('2. Scan your sheet')}</Text>
          <View style={s.card}>
            {[
              ['document-text-outline', t('The whole sheet in the picture, flat and well lit')],
              ['create-outline', t('Hours filled in')],
              ['ribbon-outline', t('Signed by the supervisor')],
              ['repeat-outline', t('Each sheet can only be used once')],
            ].map(([icon, text]) => (
              <IconText key={icon} icon={icon} text={text} color={C.ink} iconColor={C.brand} style={{ marginBottom: 8 }} />
            ))}
          </View>
          {msg ? <Note tone="danger" icon="alert-circle" text={msg} /> : null}
          <Button title={busy ? t('Checking your sheet...') : t('Take a picture')} icon="camera" onPress={() => scan(true)} disabled={!ready || busy} loading={busy} />
          <Button title={t('Choose from photos')} kind="secondary" icon="images-outline" onPress={() => scan(false)} disabled={!ready || busy} />
          <Text style={[s.body, { fontSize: 13, marginTop: 14 }]}>
            {t('No sheet? If you signed up for a sponsor’s post in Rally., the sponsor can confirm your hours instead.')}
          </Text>
        </FadeIn>
      </ScrollView>
    </View>
  );
}
