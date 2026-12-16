// One REAL place: rate it (1–5 stars), save it, share it, report it,
// and add a volunteer day you signed up for (with reminders).
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, Chip, Header, Icon, IconText, IconTile, KIND_ICONS, s } from '../ui';
import { tap, success } from '../feel';
import { getPlace } from '../data/places';
import { sharePlace } from '../share';
import { ratePlace, reportPlace, tagPlace, REPORT_REASONS } from '../community';
import { PLACE_TAGS, MAX_TAGS } from '../../lib/tags';
import { t } from '../i18n';
import { formatWhen, googleCalendarUrl, downloadIcs } from '../reminders';
import { Platform } from 'react-native';

function Stars({ value, size = 16, onPick }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable
          key={n}
          disabled={!onPick}
          onPress={() => {
            tap();
            onPick && onPick(n);
          }}
          accessibilityRole={onPick ? 'button' : undefined}
          accessibilityLabel={onPick ? `${n} star${n > 1 ? 's' : ''}` : undefined}
          hitSlop={4}
        >
          <Icon name="star" size={size} color={n <= Math.round(value) ? C.star : C.starOff} style={{ marginRight: 3 }} />
        </Pressable>
      ))}
    </View>
  );
}

function Action({ icon, label, onPress, active }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: 11,
        borderRadius: 14,
        backgroundColor: active ? C.brand : C.card,
        borderWidth: 1,
        borderColor: active ? C.brand : C.line,
        marginHorizontal: 4,
      }}
    >
      <Icon name={icon} size={20} color={active ? '#fff' : C.brand} />
      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : C.ink, marginTop: 4 }}>{label}</Text>
    </Pressable>
  );
}

function Stepper({ label, value, onMinus, onPlus }) {
  const b = (t, f) => (
    <Pressable
      onPress={() => {
        tap();
        f();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${t === '−' ? 'Earlier' : 'Later'} ${label}`}
      style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.brandSoft, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={t === '−' ? 'remove' : 'add'} size={20} color={C.brand} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
      <Text style={{ width: 64, fontWeight: '600', color: C.soft }}>{label}</Text>
      {b('−', onMinus)}
      <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: C.ink }}>{value}</Text>
      {b('+', onPlus)}
    </View>
  );
}

function nextSaturdayAt10() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(10, 0, 0, 0);
  return d;
}

// Tags people picked for this place, with the share of people who picked each.
function TagSummary({ summary, limit }) {
  const list = (summary && summary.tags) || [];
  if (!list.length) return null;
  const shown = limit ? list.slice(0, limit) : list;
  return (
    <View style={{ marginTop: limit ? 10 : 0 }}>
      {shown.map((tg) => {
        const tag = PLACE_TAGS.find((x) => x.id === tg.id);
        if (!tag) return null;
        const color = tag.good ? C.green : C.accent;
        return (
          <View key={tg.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }} accessibilityLabel={t('{tag}: {p}% of people', { tag: t(tag.label), p: tg.percent })}>
            <Icon name={tag.icon} size={16} color={color} style={{ width: 22 }} />
            <Text style={{ width: 150, fontSize: 14, fontWeight: '700', color: C.ink }} numberOfLines={1}>
              {t(tag.label)}
            </Text>
            <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden', marginHorizontal: 8 }}>
              <View style={{ width: `${tg.percent}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
            </View>
            <Text style={{ width: 40, textAlign: 'right', fontSize: 13, fontWeight: '800', color: C.soft }}>{`${tg.percent}%`}</Text>
          </View>
        );
      })}
    </View>
  );
}

// After rating: pick up to 5 words from a fixed list (no typing).
function TagPicker({ place, summary, onSummary }) {
  const [picked, setPicked] = useState((summary && summary.myTags) || []);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const saved = JSON.stringify([...((summary && summary.myTags) || [])].sort()) === JSON.stringify([...picked].sort());
  function toggle(id) {
    setMsg(null);
    if (picked.includes(id)) setPicked(picked.filter((x) => x !== id));
    else if (picked.length < MAX_TAGS) setPicked([...picked, id]);
    else setMsg({ bad: true, text: t('You can pick up to {n} tags.', { n: MAX_TAGS }) });
  }
  async function save() {
    setBusy(true);
    setMsg(null);
    const r = await tagPlace(place.key, picked);
    setBusy(false);
    if (r.ok) {
      success();
      onSummary(place.key, r.summary);
      setMsg({ bad: false, text: t('Tags saved! Thanks for helping others.') });
    } else setMsg({ bad: true, text: r.message });
  }
  return (
    <View style={{ alignSelf: 'stretch', marginTop: 16, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 }}>
      <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{t('Add tags')}</Text>
      <Text style={[s.body, { fontSize: 13.5, marginBottom: 10 }]}>{t('Pick up to {n} words that describe it.', { n: MAX_TAGS })}</Text>
      <View style={s.chips}>
        {PLACE_TAGS.map((tag) => (
          <Chip key={tag.id} label={t(tag.label)} selected={picked.includes(tag.id)} onPress={() => toggle(tag.id)} />
        ))}
      </View>
      {msg ? <IconText icon={msg.bad ? 'alert-circle' : 'checkmark-circle'} text={msg.text} color={msg.bad ? C.accent : C.green} bold style={{ marginBottom: 6 }} /> : null}
      <Button title={t('Save tags')} icon="pricetags-outline" onPress={save} loading={busy} disabled={busy || saved} />
    </View>
  );
}

export default function RealPlaceScreen({ place, summary, myRating, onRated, onSummary, isFavorite, onToggleFavorite, onAddEvent, onReported, goBack }) {
  const kind = getPlace(place.type);
  const [note, setNote] = useState('');
  const [panel, setPanel] = useState(null); // 'report' | 'event' | null
  const [sending, setSending] = useState(false);
  const [rateMsg, setRateMsg] = useState(null);
  const [reason, setReason] = useState(null);
  const [reportNote, setReportNote] = useState('');
  const [reportMsg, setReportMsg] = useState(null);
  const [when, setWhen] = useState(nextSaturdayAt10);
  const [hours, setHours] = useState(2);
  const [savedEvent, setSavedEvent] = useState(null);

  const flash = (t) => {
    setNote(t);
    setTimeout(() => setNote(''), 2500);
  };

  async function share() {
    const r = await sharePlace(place);
    if (r === 'copied') flash('Copied! Paste it in a message to a friend.');
    else if (r === 'failed') flash('Couldn’t share. Try again.');
  }

  // One tap sends the rating. Only people who rate are counted in the average.
  async function rate(stars) {
    if (myRating || sending) return;
    setSending(true);
    setRateMsg(null);
    const r = await ratePlace(place.key, stars);
    setSending(false);
    if (r.ok) {
      success();
      onRated(place.key, stars, !r.already);
    } else setRateMsg(r.message);
  }

  async function sendReport() {
    if (!reason) return setReportMsg({ bad: true, text: 'Pick a reason.' });
    const r = await reportPlace(place.key, place.name, reason, reportNote);
    if (r.ok || r.notSetUp) {
      // Hidden for this person right away, even before the report reaches anyone.
      onReported(place.key);
      setReportMsg({
        text: r.ok
          ? 'Thanks for keeping Rally safe. This place is now hidden for you, and it will be checked.'
          : 'This place is now hidden for you. (Reports can’t be sent until the app owner connects a database.)',
      });
    } else setReportMsg({ bad: true, text: r.message });
  }

  function addDay() {
    const event = {
      id: `${Date.now()}`,
      key: place.key,
      name: place.name,
      address: place.address,
      link: place.volunteerUrl || '',
      start: when.toISOString(),
      hours,
    };
    onAddEvent(event);
    setSavedEvent(event);
    success();
  }

  const shiftDay = (n) => setWhen((d) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x < new Date() ? d : x;
  });
  const shiftTime = (min) => setWhen((d) => {
    const x = new Date(d.getTime() + min * 60000);
    return x < new Date() ? d : x;
  });

  const input = [s.card, { fontSize: 16, color: C.ink, marginTop: 10, marginBottom: 4, minHeight: 44 }];

  return (
    <View style={s.screen}>
      <Header title={place.name} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconTile name={KIND_ICONS[place.type] || 'location-outline'} size={40} />
          <Text style={[s.body, { color: C.ink, marginLeft: 10, fontWeight: '600' }]}>{kind?.name}</Text>
        </View>
        <IconText
          icon="location-outline"
          text={`${place.address || 'Address not listed — look it up with a trusted adult'} · ${place.miles} mi away`}
          size={14}
          style={{ marginTop: 12 }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Stars value={summary && summary.count ? summary.rating : 0} />
          <Text style={[s.body, { fontSize: 14, marginLeft: 4 }]}>
            {summary && summary.count
              ? `${summary.rating} average · ${summary.count} rating${summary.count > 1 ? 's' : ''}`
              : 'No ratings yet'}
          </Text>
        </View>
        <TagSummary summary={summary} limit={3} />
        {place.volunteerUrl ? (
          <Button title="Volunteer sign-up page" icon="open-outline" onPress={() => Linking.openURL(place.volunteerUrl).catch(() => {})} />
        ) : (
          <View style={[s.card, { backgroundColor: C.accentSoft, borderColor: C.accentSoft, marginTop: 12, marginBottom: 0 }]}>
            <IconText
              icon="help-circle-outline"
              text="Rally couldn’t find a volunteer sign-up page for this place. A trusted adult can call or visit to ask."
              color={C.accent}
              size={14}
            />
          </View>
        )}

        <View style={{ flexDirection: 'row', marginTop: 16, marginHorizontal: -4 }}>
          <Action icon={isFavorite ? 'heart' : 'heart-outline'} label={isFavorite ? 'Saved' : 'Save'} active={isFavorite} onPress={() => {
            onToggleFavorite(place);
            flash(isFavorite ? 'Removed from Saved.' : 'Saved! Find it in the Saved tab.');
          }} />
          <Action icon="share-outline" label="Share" onPress={share} />
          <Action icon="calendar-outline" label="Add day" active={panel === 'event'} onPress={() => setPanel(panel === 'event' ? null : 'event')} />
          <Action icon="flag-outline" label="Report" active={panel === 'report'} onPress={() => setPanel(panel === 'report' ? null : 'report')} />
        </View>
        {note ? <Text style={{ marginTop: 10, fontWeight: '700', color: C.brand, textAlign: 'center' }}>{note}</Text> : null}

        {panel === 'event' ? (
          <View style={[s.card, { marginTop: 14 }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>Add a volunteer day you signed up for</Text>
            <Text style={[s.body, { fontSize: 14 }]}>Rally will remind you before it starts.</Text>
            <Stepper label="Day" value={when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} onMinus={() => shiftDay(-1)} onPlus={() => shiftDay(1)} />
            <Stepper label="Time" value={when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} onMinus={() => shiftTime(-30)} onPlus={() => shiftTime(30)} />
            <Stepper label="Hours" value={`${hours} hour${hours > 1 ? 's' : ''}`} onMinus={() => setHours((h) => Math.max(1, h - 1))} onPlus={() => setHours((h) => Math.min(8, h + 1))} />
            {savedEvent ? (
              <View style={{ marginTop: 12 }}>
                <IconText
                  icon="checkmark-circle"
                  text={`Added for ${formatWhen(savedEvent.start)}.${Platform.OS === 'web' ? '' : ' You’ll get a reminder the day before and 1 hour before.'}`}
                  color={C.green}
                  bold
                />
                <Button title="Add to Google Calendar" icon="logo-google" kind="secondary" onPress={() => Linking.openURL(googleCalendarUrl(savedEvent)).catch(() => {})} />
                {Platform.OS === 'web' ? <Button title="Download for Apple / Outlook calendar" icon="download-outline" kind="secondary" onPress={() => downloadIcs(savedEvent)} /> : null}
              </View>
            ) : (
              <Button title="Save and remind me" icon="notifications-outline" onPress={addDay} style={{ marginTop: 14 }} />
            )}
          </View>
        ) : null}

        {panel === 'report' ? (
          <View style={[s.card, { marginTop: 14 }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>What’s wrong with this listing?</Text>
            {reportMsg && !reportMsg.bad ? (
              <View>
                <IconText icon="checkmark-circle" text={reportMsg.text} color={C.green} bold style={{ marginTop: 10 }} />
                <Text style={[s.body, { fontSize: 14, marginTop: 6 }]}>If something happened that scared you, tell a trusted adult right away.</Text>
                <Button title="Back to the list" icon="chevron-back" kind="secondary" onPress={goBack} />
              </View>
            ) : (
              <View>
                {REPORT_REASONS.map((r) => (
                  <Pressable
                    key={r.id}
                    onPress={() => {
                      tap();
                      setReason(r.id);
                    }}
                    accessibilityRole="radio"
                    accessibilityLabel={r.label}
                    accessibilityState={{ checked: reason === r.id }}
                    style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 12, borderRadius: 12, marginTop: 8, borderWidth: 1.5, borderColor: reason === r.id ? C.brand : C.line, backgroundColor: reason === r.id ? C.brandSoft : C.card }}
                  >
                    <Icon name={r.icon} size={18} color={reason === r.id ? C.brand : C.soft} style={{ marginRight: 10 }} />
                    <Text style={{ fontWeight: '600', color: C.ink, flex: 1 }}>{r.label}</Text>
                    <Icon name={reason === r.id ? 'radio-button-on' : 'radio-button-off'} size={18} color={reason === r.id ? C.brand : C.faint} />
                  </Pressable>
                ))}
                <TextInput
                  value={reportNote}
                  onChangeText={setReportNote}
                  placeholder="Tell us more (optional, no personal info)"
                  placeholderTextColor={C.faint}
                  maxLength={150}
                  style={input}
                />
                {reportMsg ? <IconText icon="alert-circle" text={reportMsg.text} color={C.accent} bold /> : null}
                <Button title="Send report" icon="flag" kind="danger" onPress={sendReport} />
              </View>
            )}
          </View>
        ) : null}

        <Text style={s.h2}>Rate your experience</Text>
        <View style={[s.card, { alignItems: 'center' }]}>
          {myRating ? (
            <View style={{ alignItems: 'center' }}>
              <Stars value={myRating} size={34} />
              <Text style={{ fontSize: 17, fontWeight: '700', color: C.green, marginTop: 10 }}>Thanks for rating!</Text>
              <Text style={[s.body, { fontSize: 14 }]}>
                You gave it {myRating} star{myRating > 1 ? 's' : ''}.
              </Text>
              <TagPicker place={place} summary={summary} onSummary={onSummary} />
            </View>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <Text style={[s.body, { color: C.ink, marginBottom: 8 }]}>How many stars would you give it?</Text>
              <Stars value={0} size={40} onPick={rate} />
              {sending ? <Text style={[s.body, { fontSize: 14, marginTop: 6 }]}>Sending…</Text> : null}
              {rateMsg ? <IconText icon="alert-circle" text={rateMsg} color={C.accent} bold style={{ marginTop: 10 }} /> : null}
            </View>
          )}
        </View>
        {summary && summary.taggers ? (
          <>
            <Text style={s.h2}>{t('What volunteers say')}</Text>
            <View style={s.card}>
              <Text style={[s.body, { fontSize: 13, marginBottom: 10 }]}>{summary.taggers === 1 ? t('From 1 person who rated it and picked tags.') : t('From {n} people who rated it and picked tags.', { n: summary.taggers })}</Text>
              <TagSummary summary={summary} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
