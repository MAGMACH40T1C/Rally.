// Screens for: signing in on a new device, saving your account with an email,
// parent permission, verifying a sponsor's organization, reporting a sponsor,
// help & support, and the privacy policy / terms.
import { useEffect, useState } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { Button, C, Empty, GradientCard, Header, Icon, IconText, Note, Row, s } from '../ui';
import Logo from '../Logo';
import { FadeIn, success, tap, warn } from '../feel';
import { accountCall } from '../account';
import { t } from '../i18n';
import { PRIVACY, SUPPORT, SUPPORT_EMAIL, TERMS } from '../data/legal';

const DOCS = { privacy: PRIVACY, terms: TERMS, support: SUPPORT };
const okMessage = (r) => r.message || t('Something went wrong. Please try again.');

// ---------- email + 6-digit code (used by sign in, save account, organization) ----------
export function CodeForm({ purpose, extra = {}, emailLabel, emailHint, startLabel, onDone, beforeStart }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function start() {
    setMsg(null);
    if (beforeStart) {
      const problem = beforeStart();
      if (problem) return setMsg(problem);
    }
    setBusy(true);
    const r = await accountCall('email-start', { purpose, email: email.trim(), ...extra });
    setBusy(false);
    if (r.status === 'ok') {
      success();
      setSentTo(r.sentTo);
    } else {
      warn();
      setMsg(okMessage(r));
    }
  }
  async function verify() {
    setMsg(null);
    setBusy(true);
    const r = await accountCall('email-verify', { purpose, code });
    setBusy(false);
    if (r.status === 'ok' && r.account) {
      success();
      onDone(r.account);
    } else {
      warn();
      setMsg(okMessage(r));
    }
  }

  return (
    <View>
      {!sentTo ? (
        <>
          <Text style={s.label}>{emailLabel}</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            placeholderTextColor={C.faint}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            maxLength={120}
            style={s.input}
            accessibilityLabel={emailLabel}
          />
          {emailHint ? <IconText icon="lock-closed-outline" text={emailHint} size={12.5} style={{ marginTop: 6 }} /> : null}
          {msg ? <View style={{ marginTop: 12 }}><Note tone="danger" icon="alert-circle" text={msg} /></View> : null}
          <Button title={startLabel || t('Email me a code')} icon="mail" onPress={start} loading={busy} disabled={busy || email.trim().length < 5} />
        </>
      ) : (
        <>
          <Note tone="good" icon="mail-open" text={t('We emailed a 6-digit code to {email}. It works for 10 minutes.', { email: sentTo })} />
          <Text style={s.label}>{t('6-digit code')}</Text>
          <TextInput
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            placeholderTextColor={C.faint}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
            style={[s.input, { fontSize: 24, letterSpacing: 8, textAlign: 'center', fontWeight: '800' }]}
            accessibilityLabel={t('6-digit code')}
          />
          {msg ? <View style={{ marginTop: 12 }}><Note tone="danger" icon="alert-circle" text={msg} /></View> : null}
          <Button title={t('Confirm')} icon="checkmark" onPress={verify} loading={busy} disabled={busy || code.length !== 6} />
          <Button
            title={t('Use a different email')}
            kind="ghost"
            onPress={() => {
              setSentTo('');
              setCode('');
              setMsg(null);
            }}
          />
        </>
      )}
    </View>
  );
}

// ---------- sign in on a new device ----------
export function SignInScreen({ goBack, onSignedIn }) {
  return (
    <View style={s.screen}>
      <Header title={t('Sign in')} subtitle={t('Get your hours, levels and badges back on this device.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn>
          <Note icon="information-circle" text={t('This works if you saved your account with an email (Profile → Save my account). For kids 11–12, use the parent’s email that approved the account.')} />
          <CodeForm purpose="signin" emailLabel={t('Email you saved your account with')} onDone={onSignedIn} />
        </FadeIn>
      </ScrollView>
    </View>
  );
}

// ---------- save account ----------
export function SaveAccountScreen({ account, goBack, onAccount }) {
  const [done, setDone] = useState(false);
  const student = account.role === 'student';
  return (
    <View style={s.screen}>
      <Header title={t('Save my account')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn>
          <GradientCard>
            <Icon name="shield-checkmark" size={30} color="#fff" />
            <Text style={[s.heroTitle, { marginTop: 6 }]}>{account.emailMasked ? t('Your account is saved') : t('Don’t lose your hours')}</Text>
            <Text style={s.heroText}>
              {account.emailMasked
                ? t('Saved with {email}. On a new device, tap “Already have an account? Sign in”.', { email: account.emailMasked })
                : t('Right now your account only lives on this device. Add an email so you can sign in if you get a new phone or reset this one.')}
            </Text>
          </GradientCard>
          {done ? <Note tone="good" icon="checkmark-circle" text={t('Saved! You can now sign in on a new device.')} /> : null}
          <CodeForm
            purpose="save"
            emailLabel={account.emailMasked ? t('Change to a new email') : student ? t('Your email or a parent’s email') : t('Your email')}
            emailHint={t('Rally only keeps a scrambled version of your email for signing in. It’s never shown to anyone.')}
            onDone={(a) => {
              onAccount(a);
              setDone(true);
            }}
          />
        </FadeIn>
      </ScrollView>
    </View>
  );
}

// ---------- waiting for a parent (11–12) ----------
export function ParentNotice({ account, onAccount }) {
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  if (!account || !account.needsParent) return null;
  async function resend(parentEmail) {
    setBusy(true);
    setMsg(null);
    const r = await accountCall('consent-resend', parentEmail ? { parentEmail } : {});
    setBusy(false);
    if (r.status === 'ok') {
      success();
      onAccount(r.account);
      setChanging(false);
      setMsg({ tone: 'good', text: t('Sent! Ask your parent to check their email (and the spam folder).') });
    } else {
      warn();
      setMsg({ tone: 'danger', text: okMessage(r) });
      if (r.status === 'needs_parent') setChanging(true);
    }
  }
  return (
    <FadeIn>
      <View style={[s.card, { borderColor: C.star, backgroundColor: '#FFF7DD' }]}>
        <IconText icon="people" text={t('Waiting for a parent’s permission')} color="#7A5200" bold />
        <Text style={[s.body, { fontSize: 14, marginTop: 4, color: C.ink }]}>
          {t('We emailed {email}. Until they approve, you can look at places and matches, but you can’t add a picture, bio or hours, or sign up for events.', { email: account.parentMasked || t('your parent') })}
        </Text>
        {msg ? <View style={{ marginTop: 10 }}><Note tone={msg.tone} icon={msg.tone === 'good' ? 'checkmark-circle' : 'alert-circle'} text={msg.text} /></View> : null}
        {changing ? (
          <>
            <TextInput value={email} onChangeText={setEmail} placeholder={t('Parent’s or guardian’s email')} placeholderTextColor={C.faint} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={[s.input, { marginTop: 10 }]} accessibilityLabel={t('Parent’s or guardian’s email')} />
            <Button title={t('Send to this email')} icon="mail" onPress={() => resend(email.trim())} loading={busy} disabled={busy || email.trim().length < 5} />
          </>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
            <Button title={t('Send the email again')} kind="secondary" icon="refresh" onPress={() => resend()} loading={busy} disabled={busy} style={{ marginRight: 8 }} />
            <Button title={t('Change email')} kind="ghost" onPress={() => setChanging(true)} />
          </View>
        )}
      </View>
    </FadeIn>
  );
}

// ---------- sponsor: verify the organization ----------
export function VerifyOrgScreen({ account, goBack, onAccount }) {
  const [mode, setMode] = useState('email');
  const [orgName, setOrgName] = useState(account.orgName || '');
  const [website, setWebsite] = useState('');
  const [about, setAbout] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  if (account.orgVerified) {
    return (
      <View style={s.screen}>
        <Header title={t('Verify my organization')} onBack={goBack} />
        <ScrollView contentContainerStyle={s.pad}>
          <GradientCard>
            <Icon name="shield-checkmark" size={30} color="#fff" />
            <Text style={[s.heroTitle, { marginTop: 6 }]}>{t('Verified')}</Text>
            <Text style={s.heroText}>{`${account.orgName}${account.orgDomain ? ` · ${account.orgDomain}` : ''}`}</Text>
          </GradientCard>
          <Note tone="good" icon="checkmark-circle" text={t('Your posts show a “Verified” badge, so families know your organization is real.')} />
        </ScrollView>
      </View>
    );
  }

  async function askReview() {
    setBusy(true);
    setMsg(null);
    const r = await accountCall('org-review', { orgName, website, about, contact });
    setBusy(false);
    if (r.status === 'ok') {
      success();
      onAccount(r.account);
    } else {
      warn();
      setMsg(okMessage(r));
    }
  }

  const tabBtn = (id, label, icon) => {
    const on = mode === id;
    return (
      <Pressable
        onPress={() => {
          tap();
          setMode(id);
          setMsg(null);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: on ? C.card : 'transparent' }}
      >
        <Icon name={icon} size={16} color={on ? C.brand : C.soft} style={{ marginRight: 5 }} />
        <Text style={{ fontWeight: '800', color: on ? C.brand : C.soft, fontSize: 13.5 }}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={s.screen}>
      <Header title={t('Verify my organization')} subtitle={t('Only real, checked organizations can post for kids to see.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        {account.orgReview === 'pending' ? <Note icon="hourglass" text={t('Rally is checking {org}. You’ll get a message in your Inbox. This usually takes a few days.', { org: account.orgName })} /> : null}
        {account.orgReview === 'denied' ? <Note tone="danger" icon="close-circle" text={t('Rally couldn’t confirm your organization. You can try with a work email, or email support.')} /> : null}
        <View style={{ flexDirection: 'row', backgroundColor: C.line, borderRadius: 12, padding: 4, marginBottom: 6 }}>
          {tabBtn('email', t('Work email'), 'mail-outline')}
          {tabBtn('review', t('Manual review'), 'person-outline')}
        </View>
        <Text style={s.label}>{t('Organization name')}</Text>
        <TextInput value={orgName} onChangeText={setOrgName} placeholder={t('Like “Friends of Pease Park”')} placeholderTextColor={C.faint} maxLength={80} style={s.input} accessibilityLabel={t('Organization name')} />
        {mode === 'email' ? (
          <>
            <Text style={[s.body, { fontSize: 13.5, marginTop: 10 }]}>{t('Use an email at your organization’s own website, like name@yourgroup.org. Gmail, Yahoo and Outlook emails can’t prove an organization.')}</Text>
            <CodeForm
              purpose="org"
              extra={{ orgName }}
              emailLabel={t('Work email')}
              beforeStart={() => (orgName.trim().length < 2 ? t('Please type your organization’s name.') : null)}
              onDone={onAccount}
            />
          </>
        ) : (
          <>
            <Text style={s.label}>{t('Website or public page')}</Text>
            <TextInput value={website} onChangeText={setWebsite} placeholder="yourgroup.org" placeholderTextColor={C.faint} autoCapitalize="none" autoCorrect={false} maxLength={200} style={s.input} accessibilityLabel={t('Website or public page')} />
            <Text style={s.label}>{t('Public phone or email of the organization')}</Text>
            <TextInput value={contact} onChangeText={setContact} placeholder={t('So Rally can check you work there')} placeholderTextColor={C.faint} maxLength={150} style={s.input} accessibilityLabel={t('Public phone or email of the organization')} />
            <Text style={s.label}>{t('About your organization')}</Text>
            <TextInput value={about} onChangeText={setAbout} multiline maxLength={800} placeholder={t('What you do, and the kind of volunteer help you need')} placeholderTextColor={C.faint} style={[s.input, { minHeight: 100, textAlignVertical: 'top' }]} accessibilityLabel={t('About your organization')} />
            {msg ? <View style={{ marginTop: 12 }}><Note tone="danger" icon="alert-circle" text={msg} /></View> : null}
            <Button title={t('Ask for a review')} icon="paper-plane" onPress={askReview} loading={busy} disabled={busy || account.orgReview === 'pending'} />
            <Text style={[s.body, { fontSize: 12.5, marginTop: 8 }]}>{t('This goes to Rally’s support team, who check the organization by hand.')}</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

// ---------- report a sponsor (pop-up) ----------
const SPONSOR_REASONS = [
  ['unsafe', 'Seems unsafe', 'warning-outline'],
  ['fake', 'Fake, or not a real organization', 'help-circle-outline'],
  ['personal-info', 'Asked for personal info or to talk outside Rally.', 'chatbubbles-outline'],
  ['inappropriate', 'Rude or inappropriate', 'thumbs-down-outline'],
  ['other', 'Something else', 'ellipsis-horizontal-circle-outline'],
];

export function ReportSponsorModal({ listing, visible, onClose, onReported }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  async function send() {
    setBusy(true);
    setMsg(null);
    const r = await accountCall('report-sponsor', { id: listing.id, reason, note });
    setBusy(false);
    if (r.status === 'ok') {
      success();
      onReported();
    } else {
      warn();
      setMsg(okMessage(r));
    }
  }
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, maxHeight: '88%' }}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[s.h2, { marginTop: 0 }]}>{t('Report this sponsor')}</Text>
            <Text style={[s.body, { fontSize: 13.5, marginBottom: 10 }]}>{t('Reports go to Rally’s support team. If several people report a sponsor, their posts are hidden while Rally checks.')}</Text>
            <View style={s.group}>
              {SPONSOR_REASONS.map(([id, label, icon], i) => (
                <Row key={id} icon={icon} title={t(label)} onPress={() => setReason(id)} right={<Icon name={reason === id ? 'radio-button-on' : 'radio-button-off'} size={21} color={C.brand} />} last={i === SPONSOR_REASONS.length - 1} />
              ))}
            </View>
            <TextInput value={note} onChangeText={setNote} multiline maxLength={300} placeholder={t('What happened? (optional — no names, phone numbers or addresses)')} placeholderTextColor={C.faint} style={[s.input, { minHeight: 80, textAlignVertical: 'top' }]} accessibilityLabel={t('What happened?')} />
            <Note icon="call-outline" text={t('If someone is in danger, call 911 first.')} />
            {msg ? <Note tone="danger" icon="alert-circle" text={msg} /> : null}
            <Button title={t('Send report')} kind="danger" icon="flag" onPress={send} loading={busy} disabled={busy || !reason} />
            <Button title={t('Cancel')} kind="secondary" onPress={onClose} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- help & support ----------
export function SupportScreen({ goBack, go }) {
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  async function send() {
    setBusy(true);
    setMsg(null);
    const r = await accountCall('support', { message, replyEmail: reply.trim() || undefined });
    setBusy(false);
    if (r.status === 'ok') {
      success();
      setMessage('');
      setMsg({ tone: 'good', text: t('Sent! Rally’s support team will read it soon.') });
    } else {
      warn();
      setMsg({ tone: 'danger', text: okMessage(r) });
    }
  }
  return (
    <View style={s.screen}>
      <Header title={t('Help & support')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn>
          <GradientCard>
            <Icon name="help-buoy" size={30} color="#fff" />
            <Text style={[s.heroTitle, { marginTop: 6 }]}>{t('We’re here to help')}</Text>
            <Text style={s.heroText}>{SUPPORT_EMAIL}</Text>
            <Button title={t('Email support')} icon="mail" kind="light" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Rally help')}`).catch(() => {})} style={{ marginTop: 14 }} />
          </GradientCard>
        </FadeIn>
        <FadeIn index={1}>
          <Text style={[s.section, { marginTop: 8, marginBottom: 10 }]}>{t('Send a message')}</Text>
          <TextInput value={message} onChangeText={setMessage} multiline maxLength={1500} placeholder={t('What do you need help with?')} placeholderTextColor={C.faint} style={[s.input, { minHeight: 110, textAlignVertical: 'top' }]} accessibilityLabel={t('What do you need help with?')} />
          <TextInput value={reply} onChangeText={setReply} placeholder={t('Email for our answer (optional)')} placeholderTextColor={C.faint} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={[s.input, { marginTop: 10 }]} accessibilityLabel={t('Email for our answer (optional)')} />
          <IconText icon="lock-closed-outline" text={t('Please don’t include your real name, address, school or phone number.')} size={12.5} style={{ marginTop: 6 }} />
          {msg ? <View style={{ marginTop: 12 }}><Note tone={msg.tone} icon={msg.tone === 'good' ? 'checkmark-circle' : 'alert-circle'} text={msg.text} /></View> : null}
          <Button title={t('Send')} icon="paper-plane" onPress={send} loading={busy} disabled={busy || message.trim().length < 5} />
        </FadeIn>
        <FadeIn index={2}>
          <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('More')}</Text>
          <View style={s.group}>
            <Row icon="book-outline" title={t('Help topics')} detail={t('Reporting, lost phone, deleting your account, parents')} onPress={() => go('legal', { doc: 'support' })} />
            <Row icon="lock-closed-outline" title={t('Privacy policy')} onPress={() => go('legal', { doc: 'privacy' })} />
            <Row icon="document-text-outline" title={t('Terms of use')} onPress={() => go('legal', { doc: 'terms' })} last />
          </View>
        </FadeIn>
      </ScrollView>
    </View>
  );
}

// ---------- privacy policy / terms / help topics ----------
export function LegalView({ doc }) {
  const d = DOCS[doc] || PRIVACY;
  return (
    <View>
      <Text style={{ fontSize: 13, color: C.faint, marginBottom: 8 }}>{t('Last updated: {d}', { d: d.updated })}</Text>
      <Text style={[s.body, { color: C.ink, marginBottom: 6 }]}>{d.intro}</Text>
      {d.sections.map((sec) => (
        <View key={sec.h}>
          <Text style={[s.h2, { fontSize: 17, marginTop: 18 }]}>{sec.h}</Text>
          {sec.items.map((it, i) => (
            <View key={i} style={{ flexDirection: 'row', marginBottom: 8 }}>
              <Text style={{ color: C.brand, fontWeight: '900', marginRight: 8 }}>•</Text>
              <Text style={[s.body, { flex: 1, color: C.ink, fontSize: 14.5 }]}>{it}</Text>
            </View>
          ))}
        </View>
      ))}
      <Text style={[s.body, { fontSize: 13, marginTop: 16 }]}>{t('Questions? Email {email}', { email: SUPPORT_EMAIL })}</Text>
    </View>
  );
}

export function LegalScreen({ doc, goBack }) {
  const d = DOCS[doc] || PRIVACY;
  return (
    <View style={s.screen}>
      <Header title={d.title} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <LegalView doc={doc} />
      </ScrollView>
    </View>
  );
}

// A pop-up version (used on the first page, before there are tabs).
export function LegalModal({ doc, onClose }) {
  if (!doc) return null;
  const d = DOCS[doc] || PRIVACY;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, height: '88%' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 18, paddingBottom: 6 }}>
            <Text style={[s.h2, { flex: 1, marginTop: 0 }]}>{d.title}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Close')} hitSlop={10}>
              <Icon name="close-circle" size={28} color={C.faint} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 4 }}>
            <LegalView doc={doc} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- the agreement screen, shown before the app starts ----------
// Like other apps: the first time Rally opens (and whenever the privacy policy
// or terms change), you read them and tap "Agree and continue" before anything else.
const POLICY_POINTS = [
  ['person-outline', 'Nicknames only', 'Rally never asks for your real name, address, school or phone number.'],
  ['location-outline', 'Your location stays on your phone', 'Your ZIP code or city is only used to find places near you, and never shown on your profile.'],
  ['chatbubbles-outline', 'No chats between users', 'There are no messages between people, and your AI matches are not saved.'],
  ['people-outline', 'Kids under 13 need a parent', 'A parent or guardian approves before anything personal is added.'],
  ['shield-checkmark-outline', 'Checked for safety', 'Pictures, bios and sponsor posts are checked. Only verified organizations can post.'],
  ['trash-outline', 'Delete anytime', 'Settings → Delete my account removes everything. Rally never sells your information.'],
];

export function PolicyGate({ onAgree }) {
  const [doc, setDoc] = useState('privacy');
  const [readTo, setReadTo] = useState({ privacy: false, terms: false });
  const [checked, setChecked] = useState(false);
  const [declined, setDeclined] = useState(false);
  const bothRead = readTo.privacy && readTo.terms;

  function onScroll(e) {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 40 && !readTo[doc]) setReadTo({ ...readTo, [doc]: true });
  }

  if (declined) {
    return (
      <View style={[s.screen, { justifyContent: 'center', padding: 24 }]}>
        <Empty icon="lock-closed-outline" title={t('You need to agree to use Rally')} text={t('Rally can’t be used without agreeing to the Privacy policy and Terms of use. You can read them again any time.')}>
          <Button title={t('Read them again')} icon="arrow-back" onPress={() => setDeclined(false)} />
          <Button title={t('Questions? Email {email}', { email: SUPPORT_EMAIL })} kind="ghost" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {})} />
        </Empty>
      </View>
    );
  }

  const tabBtn = (id, label) => {
    const on = doc === id;
    return (
      <Pressable
        onPress={() => {
          tap();
          setDoc(id);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        accessibilityLabel={label}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 10, backgroundColor: on ? C.card : 'transparent' }}
      >
        <Text style={{ fontWeight: '800', fontSize: 13.5, color: on ? C.brand : C.soft }}>{label}</Text>
        {readTo[id] ? <Icon name="checkmark-circle" size={15} color={C.green} style={{ marginLeft: 5 }} /> : null}
      </Pressable>
    );
  };

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={[s.pad, { paddingBottom: 8 }]} nestedScrollEnabled>
        <FadeIn style={{ alignItems: 'center', marginTop: 8 }}>
          <Logo size={64} />
          <Text style={[s.h1, { marginTop: 12, textAlign: 'center' }]}>{t('Before you start')}</Text>
          <Text style={[s.body, { textAlign: 'center' }]}>{t('Please read how Rally keeps you safe and what it does with your information.')}</Text>
        </FadeIn>
        <FadeIn index={1}>
          <View style={[s.group, { marginTop: 14 }]}>
            {POLICY_POINTS.map(([icon, title, text], i) => (
              <Row key={title} icon={icon} title={t(title)} detail={t(text)} last={i === POLICY_POINTS.length - 1} />
            ))}
          </View>
        </FadeIn>
        <FadeIn index={2}>
          <Text style={[s.section, { marginTop: 8, marginBottom: 8 }]}>{t('Read the full documents')}</Text>
          <View style={{ flexDirection: 'row', backgroundColor: C.line, borderRadius: 12, padding: 4, marginBottom: 8 }}>
            {tabBtn('privacy', t('Privacy policy'))}
            {tabBtn('terms', t('Terms of use'))}
          </View>
          <View style={[s.card, { height: 300, padding: 0, overflow: 'hidden' }]}>
            <ScrollView key={doc} nestedScrollEnabled onScroll={onScroll} scrollEventThrottle={100} contentContainerStyle={{ padding: 14 }} accessibilityLabel={doc === 'privacy' ? t('Privacy policy') : t('Terms of use')}>
              <Text style={[s.h2, { marginTop: 0 }]}>{DOCS[doc].title}</Text>
              <LegalView doc={doc} />
            </ScrollView>
          </View>
          {!bothRead ? <IconText icon="arrow-down-circle-outline" text={t('Scroll to the end of both to continue.')} size={12.5} style={{ marginTop: 2 }} /> : null}
        </FadeIn>
      </ScrollView>
      <View style={{ padding: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card }}>
        <Pressable
          disabled={!bothRead}
          onPress={() => {
            tap();
            setChecked(!checked);
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled: !bothRead }}
          accessibilityLabel={t('I have read and agree to the Privacy policy and Terms of use')}
          style={{ flexDirection: 'row', alignItems: 'center', opacity: bothRead ? 1 : 0.45 }}
        >
          <Icon name={checked ? 'checkbox' : 'square-outline'} size={24} color={checked ? C.brand : C.faint} />
          <Text style={{ flex: 1, marginLeft: 10, fontSize: 14, color: C.ink, lineHeight: 19 }}>
            {t('I have read and agree to the Privacy policy and Terms of use. If I’m under 18, I’ve read them with a parent or guardian.')}
          </Text>
        </Pressable>
        <Button title={t('Agree and continue')} icon="checkmark-circle" onPress={onAgree} disabled={!checked || !bothRead} />
        <Pressable onPress={() => setDeclined(true)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', marginTop: 10 }}>
          <Text style={{ color: C.soft, fontWeight: '700' }}>{t('Decline')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ---------- share a link to your public profile ----------
export function ShareProfileScreen({ account, goBack, onChanged }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const kid = account.role === 'student' && account.ageGroup === '11-12';

  async function turn(on) {
    setBusy(true);
    setMsg(null);
    const r = await accountCall('share-link', { on });
    setBusy(false);
    if (r.status === 'ok') {
      setUrl(r.url);
      onChanged && onChanged();
      if (on) success();
    } else {
      warn();
      setMsg({ tone: 'danger', text: okMessage(r) });
    }
  }
  useEffect(() => {
    if (account.shareOn && !kid) turn(true);
  }, []);

  async function share() {
    const text = t('See my volunteering on Rally: {url}', { url });
    try {
      if (Platform.OS !== 'web') await Share.share({ message: text, url });
      else if (navigator.share) await navigator.share({ title: 'Rally', text, url });
      else {
        await navigator.clipboard.writeText(url);
        setMsg({ tone: 'good', text: t('Link copied!') });
      }
    } catch {
      // canceled
    }
  }
  async function copy() {
    try {
      if (Platform.OS === 'web') await navigator.clipboard.writeText(url);
      else await Share.share({ message: url });
      setMsg({ tone: 'good', text: t('Link copied!') });
    } catch {
      setMsg({ tone: 'danger', text: t('Couldn’t copy. Press and hold the link to copy it.') });
    }
  }

  return (
    <View style={s.screen}>
      <Header title={t('Share my profile')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        <FadeIn>
          <GradientCard style={{ alignItems: 'center' }}>
            <Icon name="share-social" size={30} color="#fff" />
            <Text style={[s.heroTitle, { marginTop: 6, textAlign: 'center' }]}>{t('Show off your impact')}</Text>
            <Text style={[s.heroText, { textAlign: 'center' }]}>{t('Get a web link to your public profile to share with friends, family or a teacher.')}</Text>
          </GradientCard>
        </FadeIn>
        {kid ? (
          <Note icon="lock-closed" text={t('Profile links are for ages 13 and up, to keep younger kids safe.')} />
        ) : (
          <FadeIn index={1}>
            <View style={s.card}>
              <Text style={{ fontWeight: '800', color: C.ink, marginBottom: 6 }}>{t('What people will see')}</Text>
              {[
                ['checkmark', t('Nickname, picture, level and frame')],
                ['checkmark', t('Your tag, badges and bio')],
                ['checkmark', account.hideRating ? t('Not your rating (it’s hidden)') : t('Your star rating')],
                ['close', t('Never your hours history, age, ZIP code or city')],
              ].map(([icon, text]) => (
                <IconText key={text} icon={icon} text={text} color={C.ink} iconColor={icon === 'close' ? C.accent : C.green} style={{ marginBottom: 6 }} />
              ))}
            </View>
            {msg ? <Note tone={msg.tone} icon={msg.tone === 'good' ? 'checkmark-circle' : 'alert-circle'} text={msg.text} /> : null}
            {url ? (
              <>
                <View style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}>
                  <Icon name="link" size={18} color={C.brand} style={{ marginRight: 8 }} />
                  <Text selectable style={{ flex: 1, color: C.ink, fontWeight: '700' }} numberOfLines={2} accessibilityLabel={t('Your profile link')}>
                    {url}
                  </Text>
                </View>
                <Button title={t('Share link')} icon="share-social" onPress={share} />
                <Button title={t('Copy link')} kind="secondary" icon="copy-outline" onPress={copy} />
                <Button title={t('Turn off my link')} kind="ghost" icon="eye-off-outline" onPress={() => turn(false)} loading={busy} disabled={busy} />
                <Text style={[s.body, { fontSize: 12.5, marginTop: 6 }]}>{t('Turning it off makes the old link stop working right away.')}</Text>
              </>
            ) : (
              <Button title={t('Make my profile link')} icon="link" onPress={() => turn(true)} loading={busy} disabled={busy} />
            )}
          </FadeIn>
        )}
      </ScrollView>
    </View>
  );
}
