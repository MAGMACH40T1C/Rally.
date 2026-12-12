// Sponsor screens: My posts, New post, Volunteers, one post's details.
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Badge, Button, C, Chip, Empty, GradientCard, Header, Icon, IconText, Note, Stars, Stepper, Toggle, s } from '../ui';
import { FadeIn, success, tap, warn } from '../feel';
import Avatar, { LevelPill, TagPill } from '../Avatar';
import { accountCall } from '../account';
import { Facts, ListingCard, categoryName, localDay, niceDate } from '../Listings';
import { PLACES } from '../data/places';
import { t } from '../i18n';

const today = () => localDay(0);

// ---------- My posts (sponsor home) ----------
export function SponsorPostsScreen({ account, posts, reload, go }) {
  const [refreshing, setRefreshing] = useState(false);
  const list = posts.listings || [];
  const live = list.filter((l) => l.date >= today());
  const volunteers = list.reduce((n, l) => n + (l.volunteers || []).length, 0);
  const todo = list.reduce((n, l) => n + (l.volunteers || []).filter((v) => l.date <= today() && (v.confirmedHours == null || v.stars == null)).length, 0);
  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={s.pad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={C.brand}
            onRefresh={async () => {
              setRefreshing(true);
              await reload();
              setRefreshing(false);
            }}
          />
        }
      >
        <FadeIn>
          <Text style={{ fontSize: 24, fontWeight: '900', color: C.ink, marginTop: 6, letterSpacing: -0.4 }}>{t('Hi, {name}', { name: account?.nickname || '' })}</Text>
          <Text style={[s.body, { marginBottom: 14 }]}>{t('Post opportunities, confirm hours, rate volunteers.')}</Text>
          <GradientCard>
            <View style={{ flexDirection: 'row' }}>
              {[
                [live.length, t('Live posts'), 'megaphone'],
                [volunteers, t('Volunteers'), 'people'],
                [account?.myRating?.count ? account.myRating.rating : '–', t('Your rating'), 'star'],
              ].map(([v, label, icon]) => (
                <View key={label} style={{ flex: 1, alignItems: 'center' }}>
                  <Icon name={icon} size={18} color="rgba(255,255,255,0.9)" />
                  <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{v}</Text>
                  <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' }}>{label}</Text>
                </View>
              ))}
            </View>
            <Button title={t('Post an opportunity')} icon="add-circle" kind="light" onPress={() => go('new-post')} style={{ marginTop: 16 }} />
          </GradientCard>
          {account && !account.orgVerified ? (
            <Pressable onPress={() => go('verify-org')} accessibilityRole="button">
              <Note
                icon="shield-checkmark-outline"
                text={account.orgReview === 'pending' ? t('Rally. is checking your organization. You can post when it’s verified.') : t('Verify your organization before posting. Tap here — it takes a minute with a work email.')}
              />
            </Pressable>
          ) : null}
          {account && account.onHold ? <Note tone="danger" icon="alert-circle" text={t('Your posts are hidden while Rally. reviews reports about them. Rally. will email you.')} /> : null}
          {todo ? (
            <Pressable onPress={() => go('volunteers')} accessibilityRole="button">
              <Note icon="alert-circle" text={t('{n} volunteers are waiting for hours or a rating.', { n: todo })} />
            </Pressable>
          ) : null}
        </FadeIn>
        <Text style={[s.section, { marginTop: 8, marginBottom: 10 }]}>{t('My posts')}</Text>
        {posts.status === 'loading' ? <Text style={s.body}>{t('Loading...')}</Text> : null}
        {posts.status !== 'loading' && posts.status !== 'ok' ? <Note tone="danger" icon="cloud-offline-outline" text={posts.message} /> : null}
        {posts.status === 'ok' && !list.length ? <Empty icon="megaphone-outline" title={t('No posts yet')} text={t('Your first post will show up here after its safety check.')} /> : null}
        {list.map((l, i) => (
          <ListingCard key={l.id} l={l} index={i} onPress={() => go('post-detail', { listingId: l.id })} />
        ))}
      </ScrollView>
    </View>
  );
}

// ---------- One volunteer: confirm hours + rate ----------
function VolunteerCard({ v, l, onUpdated, go }) {
  const [hours, setHours] = useState(l.hoursMax);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const canAct = l.date <= today();
  async function run(action, extra) {
    setBusy(action);
    setMsg(null);
    const r = await accountCall(action, { id: l.id, pid: v.pid, ...extra });
    setBusy('');
    if (r.status === 'ok') {
      success();
      onUpdated(r);
    } else {
      warn();
      setMsg(r.message || t('Something went wrong. Please try again.'));
    }
  }
  return (
    <View style={s.card}>
      <Pressable onPress={() => go('public-profile', { person: v })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Avatar avatar={v.avatar} nickname={v.nickname} level={v.level} frame={v.frame} size={44} />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: C.ink }}>{v.nickname}</Text>
            <LevelPill level={v.level} />
          </View>
          {v.tag ? <View style={{ marginTop: 3 }}><TagPill tag={v.tag} size="small" /></View> : null}
          {v.rating ? <Text style={{ fontSize: 12.5, color: C.soft }}>{v.rating.count ? `★ ${v.rating.rating} (${v.rating.count})` : t('No ratings yet')}</Text> : null}
        </View>
        <Icon name="chevron-forward" size={18} color={C.faint} />
      </Pressable>
      {msg ? <View style={{ marginTop: 10 }}><Note tone="danger" icon="alert-circle" text={msg} /></View> : null}
      {!canAct ? (
        <IconText icon="time-outline" text={t('You can confirm hours and rate on or after {d}.', { d: niceDate(l.date) })} size={13} style={{ marginTop: 10 }} />
      ) : (
        <>
          <View style={{ height: 1, backgroundColor: C.line, marginVertical: 12 }} />
          {v.confirmedHours != null ? (
            <IconText icon="checkmark-circle" text={t('{n} hours added', { n: v.confirmedHours })} color={C.green} bold />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Stepper value={hours} onChange={setHours} min={l.hoursMin} max={l.hoursMax} step={0.5} suffix=" h" label={t('hours')} />
              <Button title={t('Confirm')} icon="checkmark" onPress={() => run('confirm-hours', { hours })} loading={busy === 'confirm-hours'} disabled={busy !== ''} style={{ marginTop: 0 }} />
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>{v.stars ? t('Your rating') : t('Rate how they did')}</Text>
            <Stars value={v.stars || 0} size={26} onPick={v.stars || busy ? undefined : (n) => run('rate-volunteer', { stars: n })} />
          </View>
        </>
      )}
    </View>
  );
}

// ---------- Volunteers tab ----------
export function VolunteersScreen({ posts, reload, onPosts, go }) {
  const [refreshing, setRefreshing] = useState(false);
  const withPeople = (posts.listings || []).filter((l) => (l.volunteers || []).length);
  return (
    <View style={s.screen}>
      <Header title={t('Volunteers')} subtitle={t('Confirm hours and rate how volunteers did.')} />
      <ScrollView
        contentContainerStyle={s.pad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={C.brand}
            onRefresh={async () => {
              setRefreshing(true);
              await reload();
              setRefreshing(false);
            }}
          />
        }
      >
        <Note icon="lock-closed" text={t('You only see volunteers’ nicknames, pictures, levels and ratings. No contact info is shared.')} />
        {posts.status === 'ok' && !withPeople.length ? <Empty icon="people-outline" title={t('No volunteers yet')} text={t('When people sign up for your posts, they show up here.')} /> : null}
        {withPeople.map((l, i) => (
          <FadeIn key={l.id} index={i}>
            <Text style={[s.section, { marginTop: 12, marginBottom: 8 }]}>{`${l.title} · ${niceDate(l.date)}`}</Text>
            {l.volunteers.map((v) => (
              <VolunteerCard key={v.pid} v={v} l={l} go={go} onUpdated={(r) => onPosts(r)} />
            ))}
          </FadeIn>
        ))}
      </ScrollView>
    </View>
  );
}

// ---------- One post (sponsor view) ----------
export function PostDetailScreen({ listing: l, goBack, onPosts, go }) {
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  if (!l) {
    return (
      <View style={s.screen}>
        <Header title={t('Post')} onBack={goBack} />
        <Empty icon="trash-outline" title={t('This post was removed')} />
      </View>
    );
  }
  return (
    <View style={s.screen}>
      <Header title={t('Your post')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <FadeIn>
          <GradientCard>
            <Badge text={categoryName(l.category)} color="#fff" bg="rgba(255,255,255,0.22)" icon="pricetag" />
            <Text style={s.heroTitle}>{l.title}</Text>
            <Text style={s.heroText}>{l.org}</Text>
            <IconText icon="checkmark-circle" text={t('Live · passed the safety check')} color="#fff" bold size={13} style={{ marginTop: 10 }} />
          </GradientCard>
          <Text style={[s.body, { color: C.ink, marginBottom: 14 }]}>{l.description}</Text>
          <Facts l={l} />
          {l.volunteerRating ? <IconText icon="star" text={t('Volunteers rated this event {n} / 5', { n: l.volunteerRating })} color={C.ink} iconColor={C.star} bold /> : null}
        </FadeIn>
        <Text style={[s.section, { marginTop: 18, marginBottom: 8 }]}>{t('Volunteers ({n})', { n: (l.volunteers || []).length })}</Text>
        {!(l.volunteers || []).length ? <Note icon="people-outline" text={t('Nobody has signed up yet.')} /> : null}
        {(l.volunteers || []).map((v) => (
          <VolunteerCard key={v.pid} v={v} l={l} go={go} onUpdated={onPosts} />
        ))}
        {!sure ? (
          <Button title={t('Remove this post')} kind="secondary" icon="trash-outline" onPress={() => setSure(true)} />
        ) : (
          <View style={[s.card, { borderColor: C.accent, marginTop: 12 }]}>
            <Text style={{ fontWeight: '700', color: C.ink }}>{t('Remove it? Signed-up volunteers get a “canceled” message.')}</Text>
            <Button
              title={t('Yes, remove')}
              kind="danger"
              icon="trash"
              loading={busy}
              onPress={async () => {
                setBusy(true);
                const r = await accountCall('remove-post', { id: l.id });
                setBusy(false);
                if (r.status === 'ok') {
                  success();
                  goBack();
                  onPosts(null);
                }
              }}
            />
            <Button title={t('Keep it')} kind="secondary" onPress={() => setSure(false)} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// ---------- New post ----------
const EMPTY_POST = { title: '', org: '', description: '', category: '', address: '', ageMin: 13, ageMax: 17, hoursMin: 1, hoursMax: 3, date: '', time: '', spots: 10, bring: '', supervised: true };

function nextDays(n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(localDay(i));
  return out;
}

function Field({ label, children, hint }) {
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      {children}
      {hint ? <Text style={{ fontSize: 12.5, color: C.soft, marginTop: 4 }}>{hint}</Text> : null}
    </View>
  );
}

// Shown instead of the form until the organization is verified.
function VerifyFirst({ account, go }) {
  const pending = account && account.orgReview === 'pending';
  return (
    <Empty
      icon="shield-checkmark-outline"
      title={pending ? t('Your organization is being checked') : t('Verify your organization first')}
      text={pending ? t('Rally. will message your Inbox when it’s done. You can post right after.') : t('Kids see these posts, so only real, checked organizations can post. It takes a minute with a work email.')}
    >
      <Button title={pending ? t('See status') : t('Verify my organization')} icon="shield-checkmark" onPress={() => go('verify-org')} />
    </Empty>
  );
}

export function NewPostScreen({ onPosted, onBanned, goBack, account, go }) {
  const [p, setP] = useState(EMPTY_POST);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k, v) => setP((old) => ({ ...old, [k]: v }));
  const input = (k, placeholder, extra = {}) => (
    <TextInput value={String(p[k])} onChangeText={(v) => set(k, v)} placeholder={placeholder} placeholderTextColor={C.faint} style={s.input} accessibilityLabel={placeholder} {...extra} />
  );
  const days = nextDays(60);

  async function submit() {
    setMsg(null);
    setBusy(true);
    const r = await accountCall('post', { post: p }, 90000);
    setBusy(false);
    if (r.status === 'ok') {
      success();
      setP(EMPTY_POST);
      onPosted(r.listing);
    } else if (r.status === 'needs_verification') {
      warn();
      go('verify-org');
    } else if (r.status === 'banned') {
      warn();
      onBanned(r);
    } else {
      warn();
      setMsg(r.message || t('Something went wrong. Please try again.'));
    }
  }

  if (account && !account.orgVerified) {
    return (
      <View style={s.screen}>
        <Header title={t('New post')} onBack={goBack} />
        <ScrollView contentContainerStyle={s.pad}>
          <VerifyFirst account={account} go={go} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <Header title={t('New post')} subtitle={t('Every post is checked for safety before it goes live.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <Note icon="shield-checkmark" text={t('Use a real public place (not a home). Unsafe or fake posts are removed and the account is banned for 2 weeks.')} />
        <Field label={t('Name of the opportunity')}>{input('title', t('Like “Saturday Park Clean-Up”'), { maxLength: 80 })}</Field>
        <Field label={t('Organization')}>{input('org', t('Like “Friends of Pease Park”'), { maxLength: 80 })}</Field>
        <Field label={t('What will volunteers do?')} hint={`${p.description.length}/1000 · ${t('No phone numbers, emails or links. Volunteers sign up in Rally.')}`}>
          {input('description', t('Tasks, who they’ll work with, what to expect'), { multiline: true, maxLength: 1000, style: [s.input, { minHeight: 110, textAlignVertical: 'top' }] })}
        </Field>
        <Field label={t('Category')}>
          <View style={s.chips}>
            {PLACES.map((k) => (
              <Chip key={k.id} label={t(k.short)} selected={p.category === k.id} onPress={() => set('category', k.id)} />
            ))}
            <Chip label={t('Other')} selected={p.category === 'other'} onPress={() => set('category', 'other')} />
          </View>
        </Field>
        <Field label={t('Address')} hint={t('Street, city and state of the public place. Rally. checks it on the map.')}>
          {input('address', t('Like “1100 Kingsbury St, Austin, TX”'), { maxLength: 150, autoComplete: 'off' })}
        </Field>

        <Field label={t('Age range')}>
          <View style={[s.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 0 }]}>
            <View>
              <Text style={{ fontSize: 12, color: C.soft, fontWeight: '700' }}>{t('FROM')}</Text>
              <Stepper value={p.ageMin} onChange={(v) => set('ageMin', Math.min(v, p.ageMax))} min={11} max={99} label={t('lowest age')} />
            </View>
            <View>
              <Text style={{ fontSize: 12, color: C.soft, fontWeight: '700' }}>{t('TO')}</Text>
              <Stepper value={p.ageMax} onChange={(v) => set('ageMax', Math.max(v, p.ageMin))} min={11} max={99} label={t('highest age')} />
            </View>
          </View>
          <View style={[s.chips, { marginTop: 8 }]}>
            <Chip label={t('Teens 13–17')} selected={p.ageMin === 13 && p.ageMax === 17} onPress={() => setP({ ...p, ageMin: 13, ageMax: 17 })} />
            <Chip label={t('Everyone 11+')} selected={p.ageMin === 11 && p.ageMax === 99} onPress={() => setP({ ...p, ageMin: 11, ageMax: 99 })} />
            <Chip label={t('Adults 18+')} selected={p.ageMin === 18 && p.ageMax === 99} onPress={() => setP({ ...p, ageMin: 18, ageMax: 99 })} />
          </View>
          <Text style={{ fontSize: 12.5, color: C.soft }}>{p.ageMax >= 99 ? t('99 means “and older”.') : ''}</Text>
        </Field>

        <Field label={t('Hours volunteers get')} hint={t('Volunteers’ hours are capped to this range.')}>
          <View style={[s.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 0 }]}>
            <View>
              <Text style={{ fontSize: 12, color: C.soft, fontWeight: '700' }}>{t('AT LEAST')}</Text>
              <Stepper value={p.hoursMin} onChange={(v) => set('hoursMin', Math.min(v, p.hoursMax))} min={0.5} max={12} step={0.5} suffix=" h" label={t('fewest hours')} />
            </View>
            <View>
              <Text style={{ fontSize: 12, color: C.soft, fontWeight: '700' }}>{t('UP TO')}</Text>
              <Stepper value={p.hoursMax} onChange={(v) => set('hoursMax', Math.max(v, p.hoursMin))} min={0.5} max={12} step={0.5} suffix=" h" label={t('most hours')} />
            </View>
          </View>
        </Field>

        <Field label={t('Date')}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {days.map((d) => {
              const on = p.date === d;
              const dt = new Date(`${d}T12:00:00`);
              return (
                <Pressable
                  key={d}
                  onPress={() => {
                    tap();
                    set('date', d);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={d}
                  style={{ width: 58, paddingVertical: 10, marginRight: 8, borderRadius: 14, alignItems: 'center', borderWidth: 1.5, borderColor: on ? C.brand : C.line, backgroundColor: on ? C.brand : C.card }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: on ? '#fff' : C.soft }}>{dt.toLocaleDateString(undefined, { weekday: 'short' })}</Text>
                  <Text style={{ fontSize: 20, fontWeight: '900', color: on ? '#fff' : C.ink }}>{dt.getDate()}</Text>
                  <Text style={{ fontSize: 11, color: on ? '#fff' : C.soft }}>{dt.toLocaleDateString(undefined, { month: 'short' })}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Field>
        <Field label={t('Time')}>{input('time', t('Like “9:00 AM – 12:00 PM”'), { maxLength: 40 })}</Field>
        <Field label={t('How many volunteers?')}>
          <Stepper value={p.spots} onChange={(v) => set('spots', v)} min={1} max={500} label={t('volunteers')} />
        </Field>
        <Field label={t('What to bring (optional)')}>{input('bring', t('Like “Water bottle, closed-toe shoes”'), { maxLength: 200 })}</Field>
        <View style={[s.card, { flexDirection: 'row', alignItems: 'center', marginTop: 16 }]}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={{ fontWeight: '700', color: C.ink }}>{t('An adult supervisor will be on site')}</Text>
            <Text style={{ fontSize: 12.5, color: C.soft }}>{t('Required when volunteers under 18 can come.')}</Text>
          </View>
          <Toggle value={p.supervised} onChange={(v) => set('supervised', v)} label={t('An adult supervisor will be on site')} />
        </View>

        {msg ? <Note tone="danger" icon="alert-circle" text={msg} /> : null}
        <Button title={busy ? t('Checking for safety...') : t('Post it')} icon="paper-plane" onPress={submit} loading={busy} disabled={busy} />
        <Text style={[s.body, { fontSize: 12.5, marginTop: 10, textAlign: 'center' }]}>{t('Rally. checks the address on the map and asks AI if the place or activity is unsafe.')}</Text>
      </ScrollView>
    </View>
  );
}

// ---------- Someone's public profile ----------
export function PublicProfileScreen({ person: v, goBack }) {
  return (
    <View style={s.screen}>
      <Header title={v.nickname} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <FadeIn>
          <GradientCard style={{ alignItems: 'center', paddingTop: 24 }}>
            <Avatar avatar={v.avatar} nickname={v.nickname} level={v.level || 1} frame={v.frame} size={96} showLevel={Boolean(v.level)} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{v.nickname}</Text>
              {v.level ? <LevelPill level={v.level} /> : null}
            </View>
            {v.tag ? <View style={{ marginTop: 8, alignSelf: 'center' }}><TagPill tag={v.tag} /></View> : null}
            <View style={{ marginTop: 10, alignItems: 'center' }}>
              {v.rating ? (
                v.rating.count ? (
                  <>
                    <Stars value={v.rating.rating} size={20} color="#fff" />
                    <Text style={{ color: '#fff', marginTop: 2, fontWeight: '700' }}>{t('{r} from {n} ratings', { r: v.rating.rating, n: v.rating.count })}</Text>
                  </>
                ) : (
                  <Text style={{ color: '#fff' }}>{t('No ratings yet')}</Text>
                )
              ) : (
                <IconText icon="eye-off" text={t('Rating is private')} color="#fff" />
              )}
            </View>
          </GradientCard>
        </FadeIn>
        {v.bio ? (
          <View style={s.card}>
            <Text style={{ fontWeight: '800', color: C.ink, marginBottom: 4 }}>{t('About')}</Text>
            <Text style={[s.body, { color: C.ink }]}>{v.bio}</Text>
          </View>
        ) : null}
        {(v.badges || []).length ? (
          <View style={[s.chips, { marginTop: 6 }]}>
            {v.badges.map((b) => (
              <Badge key={b.id} text={t(b.name)} icon={b.icon} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

// ---------- Banned ----------
export function BanScreen({ ban, onDelete }) {
  const days = Math.max(1, Math.ceil((ban.until - Date.now()) / 86400000));
  return (
    <View style={[s.screen, { justifyContent: 'center', padding: 24 }]}>
      <FadeIn style={{ alignItems: 'center' }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="ban" size={44} color={C.accent} />
        </View>
        <Text style={[s.h1, { textAlign: 'center', marginTop: 18 }]}>{t('You were banned for 2 weeks')}</Text>
        <Text style={[s.body, { textAlign: 'center', marginTop: 8, color: C.ink }]}>{t('You were banned for 2 weeks for falsely using the app.')}</Text>
        {ban.reason ? <Note tone="danger" icon="alert-circle" text={`${t('Reason')}: ${ban.reason}`} /> : null}
        <Text style={[s.body, { textAlign: 'center', marginTop: 6 }]}>{t('{n} days left · Ends {d}', { n: days, d: new Date(ban.until).toLocaleDateString() })}</Text>
        <Text style={[s.body, { textAlign: 'center', fontSize: 13, marginTop: 14 }]}>{t('Your posts are hidden until the ban ends. Rally. only allows safe, real volunteer opportunities at public places.')}</Text>
      </FadeIn>
    </View>
  );
}
