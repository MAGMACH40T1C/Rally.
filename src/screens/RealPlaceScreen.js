// One REAL place: save it, share it, report it, see and write reviews,
// and add a volunteer day you signed up for (with reminders).
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, Header, Spinner, s } from '../ui';
import { tap, success } from '../feel';
import { getPlace } from '../data/places';
import { sharePlace } from '../share';
import { getReviews, postReview, reportPlace, reportReview, REPORT_REASONS } from '../community';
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
          <Text style={{ fontSize: size, color: n <= Math.round(value) ? '#F5A524' : '#D8D2C8', marginRight: 2 }}>★</Text>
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
      style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: active ? C.brand : C.brandSoft, marginHorizontal: 4 }}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      <Text style={{ fontSize: 13, fontWeight: '800', color: active ? '#fff' : C.brand, marginTop: 2 }}>{label}</Text>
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
      <Text style={{ fontSize: 22, fontWeight: '900', color: C.brand }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
      <Text style={{ width: 64, fontWeight: '800', color: C.soft }}>{label}</Text>
      {b('−', onMinus)}
      <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: C.ink }}>{value}</Text>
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

export default function RealPlaceScreen({ place, summary, isFavorite, onToggleFavorite, onAddEvent, onReported, goBack }) {
  const kind = getPlace(place.type);
  const [note, setNote] = useState('');
  const [panel, setPanel] = useState(null); // 'report' | 'event' | null
  const [reviews, setReviews] = useState({ state: 'loading', list: [] });
  const [myStars, setMyStars] = useState(0);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [reviewMsg, setReviewMsg] = useState(null);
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

  async function loadReviews() {
    const r = await getReviews(place.key);
    setReviews(r.ok ? { state: 'ok', list: r.reviews } : { state: 'error', list: [], message: r.message });
  }
  useEffect(() => {
    loadReviews();
  }, [place.key]);

  async function share() {
    const r = await sharePlace(place);
    if (r === 'copied') flash('🔗 Copied! Paste it in a message to a friend.');
    else if (r === 'failed') flash('Couldn’t share. Try again.');
  }

  async function sendReview() {
    if (!myStars) return setReviewMsg({ bad: true, text: 'Tap 1 to 5 stars first.' });
    setPosting(true);
    setReviewMsg(null);
    const r = await postReview(place.key, myStars, comment);
    setPosting(false);
    if (r.ok) {
      success();
      setMyStars(0);
      setComment('');
      setReviewMsg({ text: '✅ Thanks! Your review is posted.' });
      loadReviews();
    } else setReviewMsg({ bad: true, text: r.message });
  }

  async function sendReport() {
    if (!reason) return setReportMsg({ bad: true, text: 'Pick a reason.' });
    const r = await reportPlace(place.key, place.name, reason, reportNote);
    if (r.ok || r.notSetUp) {
      // Hidden for this person right away, even before the report reaches anyone.
      onReported(place.key);
      setReportMsg({
        text: r.ok
          ? '✅ Thanks for keeping Rally. safe. This place is now hidden for you, and it will be checked.'
          : '✅ This place is now hidden for you. (Reports can’t be sent until the app owner connects a database.)',
      });
    } else setReportMsg({ bad: true, text: r.message });
  }

  async function flagReview(id) {
    const r = await reportReview(id);
    if (r.ok) {
      flash('✅ Thanks. That comment is hidden.');
      loadReviews();
    } else flash(r.message);
  }

  function addDay() {
    const event = {
      id: `${Date.now()}`,
      key: place.key,
      name: place.name,
      address: place.address,
      link: place.volunteerUrl || place.website,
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
        <Text style={[s.body, { color: C.ink }]}>
          {kind?.emoji} {kind?.name}
        </Text>
        <Text style={[s.body, { marginTop: 4 }]}>
          📍 {place.address || 'Address not listed — look it up with a trusted adult'} · {place.miles} mi away
        </Text>
        {summary && summary.count ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            <Stars value={summary.rating} />
            <Text style={[s.body, { fontSize: 14, marginLeft: 6 }]}>
              {summary.rating} · {summary.count} review{summary.count > 1 ? 's' : ''}
            </Text>
          </View>
        ) : null}
        {place.confirmed ? (
          <Text style={{ fontWeight: '800', color: C.green, marginTop: 8 }}>✅ Has a volunteer page on its own website</Text>
        ) : (
          <Text style={{ fontWeight: '700', color: C.accent, marginTop: 8 }}>Volunteering not confirmed — a trusted adult can call or visit to ask.</Text>
        )}
        {place.volunteerUrl || place.website ? (
          <Button
            title={place.volunteerUrl ? 'Volunteer sign-up page ↗' : 'Website ↗'}
            onPress={() => Linking.openURL(place.volunteerUrl || place.website).catch(() => {})}
          />
        ) : null}

        <View style={{ flexDirection: 'row', marginTop: 16, marginHorizontal: -4 }}>
          <Action icon={isFavorite ? '♥' : '♡'} label={isFavorite ? 'Saved' : 'Save'} active={isFavorite} onPress={() => {
            onToggleFavorite(place);
            flash(isFavorite ? 'Removed from Saved.' : '♥ Saved! Find it in the Saved tab.');
          }} />
          <Action icon="↗" label="Share" onPress={share} />
          <Action icon="🗓️" label="Add day" active={panel === 'event'} onPress={() => setPanel(panel === 'event' ? null : 'event')} />
          <Action icon="🚩" label="Report" active={panel === 'report'} onPress={() => setPanel(panel === 'report' ? null : 'report')} />
        </View>
        {note ? <Text style={{ marginTop: 10, fontWeight: '800', color: C.brand, textAlign: 'center' }}>{note}</Text> : null}

        {panel === 'event' ? (
          <View style={[s.card, { marginTop: 14 }]}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: C.ink }}>Add a volunteer day you signed up for</Text>
            <Text style={[s.body, { fontSize: 14 }]}>Rally. will remind you before it starts.</Text>
            <Stepper label="Day" value={when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} onMinus={() => shiftDay(-1)} onPlus={() => shiftDay(1)} />
            <Stepper label="Time" value={when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} onMinus={() => shiftTime(-30)} onPlus={() => shiftTime(30)} />
            <Stepper label="Hours" value={`${hours} hour${hours > 1 ? 's' : ''}`} onMinus={() => setHours((h) => Math.max(1, h - 1))} onPlus={() => setHours((h) => Math.min(8, h + 1))} />
            {savedEvent ? (
              <View style={{ marginTop: 12 }}>
                <Text style={{ fontWeight: '800', color: C.green }}>
                  ✅ Added for {formatWhen(savedEvent.start)}.{Platform.OS === 'web' ? '' : ' You’ll get a reminder the day before and 1 hour before.'}
                </Text>
                <Button title="Add to Google Calendar ↗" kind="ghost" onPress={() => Linking.openURL(googleCalendarUrl(savedEvent)).catch(() => {})} />
                {Platform.OS === 'web' ? <Button title="Download for Apple / Outlook calendar" kind="ghost" onPress={() => downloadIcs(savedEvent)} /> : null}
              </View>
            ) : (
              <Button title="Save and remind me" onPress={addDay} style={{ marginTop: 14 }} />
            )}
          </View>
        ) : null}

        {panel === 'report' ? (
          <View style={[s.card, { marginTop: 14 }]}>
            <Text style={{ fontSize: 17, fontWeight: '900', color: C.ink }}>What’s wrong with this listing?</Text>
            {reportMsg && !reportMsg.bad ? (
              <View>
                <Text style={{ fontWeight: '800', color: C.green, marginTop: 10 }}>{reportMsg.text}</Text>
                <Text style={[s.body, { fontSize: 14, marginTop: 6 }]}>If something happened that scared you, tell a trusted adult right away.</Text>
                <Button title="‹ Back to the list" kind="ghost" onPress={goBack} />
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
                    accessibilityState={{ checked: reason === r.id }}
                    style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, marginTop: 8, borderWidth: 2, borderColor: reason === r.id ? C.brand : C.line, backgroundColor: reason === r.id ? C.brandSoft : '#fff' }}
                  >
                    <Text style={{ fontWeight: '700', color: C.ink }}>{r.label}</Text>
                  </Pressable>
                ))}
                <TextInput
                  value={reportNote}
                  onChangeText={setReportNote}
                  placeholder="Tell us more (optional, no personal info)"
                  placeholderTextColor="#9AA0B5"
                  maxLength={150}
                  style={input}
                />
                {reportMsg ? <Text style={{ color: C.accent, fontWeight: '700' }}>{reportMsg.text}</Text> : null}
                <Button title="Send report" kind="accent" onPress={sendReport} />
              </View>
            )}
          </View>
        ) : null}

        <Text style={s.h2}>Rate your experience</Text>
        <View style={s.card}>
          <Stars value={myStars} size={34} onPick={setMyStars} />
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="What was it like? (optional)"
            placeholderTextColor="#9AA0B5"
            maxLength={200}
            multiline
            style={[input, { minHeight: 70, textAlignVertical: 'top' }]}
          />
          <Text style={[s.body, { fontSize: 12 }]}>
            Shown as “A Rally. volunteer” — never your name. Comments are checked first. No phone numbers, emails, links, addresses or social media.
          </Text>
          {reviewMsg ? <Text style={{ marginTop: 8, fontWeight: '700', color: reviewMsg.bad ? C.accent : C.green }}>{reviewMsg.text}</Text> : null}
          <Button title={posting ? 'Checking…' : 'Post review'} onPress={sendReview} disabled={posting} loading={posting} />
        </View>

        <Text style={s.h2}>What volunteers said</Text>
        {reviews.state === 'loading' ? <Spinner label="Loading reviews..." /> : null}
        {reviews.state === 'error' ? <Text style={[s.body, { fontSize: 14 }]}>{reviews.message}</Text> : null}
        {reviews.state === 'ok' && reviews.list.length === 0 ? <Text style={[s.body, { fontSize: 14 }]}>No reviews yet. Be the first!</Text> : null}
        {reviews.list.map((r) => (
          <View key={r.id} style={s.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Stars value={r.rating} />
              <Text style={[s.body, { fontSize: 12 }]}>{new Date(r.at).toLocaleDateString()}</Text>
            </View>
            {r.text ? <Text style={{ fontSize: 15, color: C.ink, marginTop: 6 }}>{r.text}</Text> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Text style={[s.body, { fontSize: 12 }]}>{r.by}</Text>
              <Pressable onPress={() => flagReview(r.id)} accessibilityRole="button" hitSlop={8}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: C.accent }}>🚩 Report comment</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
