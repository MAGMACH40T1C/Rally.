// Edit profile: picture (with a safety warning first) and a short bio (500 characters).
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, Header, Icon, IconText, Note, s } from '../ui';
import { FadeIn, success, tap, warn } from '../feel';
import Avatar, { PRESET_AVATARS } from '../Avatar';
import { LinearGradient } from 'expo-linear-gradient';
import { accountCall, pickPicture } from '../account';
import { t } from '../i18n';

const BIO_MAX = 500;

export default function EditProfileScreen({ account, goBack, onAccount }) {
  const [bio, setBio] = useState(account.bio || '');
  const [warnOpen, setWarnOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const sponsor = account.role === 'sponsor';

  async function send(action, extra, okText) {
    setBusy(action);
    setMsg(null);
    const r = await accountCall(action, extra);
    setBusy('');
    if (r.status === 'ok' && r.account) {
      success();
      onAccount(r.account);
      setMsg({ tone: 'good', text: okText });
      return true;
    }
    warn();
    setMsg({ tone: 'danger', text: r.message || t('Something went wrong. Please try again.') });
    return false;
  }

  async function upload() {
    setWarnOpen(false);
    let image;
    try {
      image = await pickPicture({ width: 256, quality: 0.72, square: true });
    } catch (e) {
      setMsg({ tone: 'danger', text: e.message });
      return;
    }
    if (!image) return;
    await send('avatar', { image }, t('New picture saved! It passed the safety check.'));
  }

  return (
    <View style={s.screen}>
      <Header title={t('Edit profile')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn style={{ alignItems: 'center' }}>
          <Avatar avatar={account.avatar} nickname={account.nickname} level={sponsor ? 1 : account.level} frame={account.frame} size={104} showLevel={!sponsor} />
          <Button title={t('Upload a picture')} icon="image-outline" kind="secondary" onPress={() => setWarnOpen(true)} loading={busy === 'avatar'} disabled={busy !== ''} style={{ alignSelf: 'stretch' }} />
        </FadeIn>

        {msg ? (
          <View style={{ marginTop: 12 }}>
            <Note tone={msg.tone} icon={msg.tone === 'good' ? 'checkmark-circle' : 'alert-circle'} text={msg.text} />
          </View>
        ) : null}

        <FadeIn index={1}>
          <Text style={s.label}>{t('Or pick one of ours')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
            {PRESET_AVATARS.map((p) => {
              const on = account.avatar === `preset:${p.id}`;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    tap();
                    send('avatar', { preset: `preset:${p.id}` }, t('Picture saved!'));
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('Picture: {name}', { name: p.id })}
                  style={{ margin: 5, borderRadius: 32, borderWidth: 3, borderColor: on ? C.brand : 'transparent' }}
                >
                  <LinearGradient colors={p.colors} style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={p.icon} size={26} color="#fff" />
                  </LinearGradient>
                </Pressable>
              );
            })}
          </View>
        </FadeIn>

        <FadeIn index={2}>
          <Text style={s.label}>{t('Short bio')}</Text>
          <TextInput
            value={bio}
            onChangeText={(v) => setBio(v.slice(0, BIO_MAX))}
            multiline
            maxLength={BIO_MAX}
            placeholder={sponsor ? t('What your team does and the kind of help you need.') : t('What you like to do, causes you care about, what you want to try next.')}
            placeholderTextColor={C.faint}
            style={[s.input, { minHeight: 130, textAlignVertical: 'top' }]}
            accessibilityLabel={t('Short bio')}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <IconText icon="lock-closed-outline" text={t('No names, school, phone, address or social media.')} size={12.5} style={{ flex: 1 }} />
            <Text style={{ fontSize: 12.5, color: bio.length > 460 ? C.accent : C.faint, fontWeight: '700' }}>{`${bio.length}/${BIO_MAX}`}</Text>
          </View>
          <Button title={t('Save bio')} icon="checkmark" onPress={() => send('profile', { bio }, t('Bio saved!'))} loading={busy === 'profile'} disabled={busy !== '' || bio === (account.bio || '')} />
        </FadeIn>
      </ScrollView>

      {/* The warning shown BEFORE choosing a picture. */}
      <Modal visible={warnOpen} transparent animationType="fade" onRequestClose={() => setWarnOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <View style={[s.card, { width: '100%', maxWidth: 360, padding: 22 }]}>
            <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
              <Icon name="warning" size={28} color={C.accent} />
            </View>
            <Text style={[s.h2, { textAlign: 'center', marginTop: 12 }]}>{t('Before you upload')}</Text>
            <Text style={[s.body, { color: C.ink }]}>{t('Your profile picture should NOT be you or any real person. Only use safe pictures, like:')}</Text>
            {[
              ['paw', t('A pet or animal')],
              ['color-palette', t('A drawing or cartoon')],
              ['leaf', t('Nature or a place')],
              ['football', t('Something you like')],
            ].map(([icon, text]) => (
              <IconText key={icon} icon={icon} text={text} color={C.ink} style={{ marginTop: 8 }} iconColor={C.brand} />
            ))}
            <Text style={[s.body, { fontSize: 13, marginTop: 12 }]}>{t('Every picture is checked. Photos of people, or anything unsafe, are turned down.')}</Text>
            <Button title={t('I understand, choose a picture')} icon="images-outline" onPress={upload} />
            <Button title={t('Cancel')} kind="secondary" onPress={() => setWarnOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
