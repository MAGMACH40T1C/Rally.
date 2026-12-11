// Frames & tags: every level frame (1–20), special frames from achievements, and tags.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Chip, Header, Icon, Note, s } from '../ui';
import { FadeIn, success, tap, warn } from '../feel';
import Avatar from '../Avatar';
import { LEVEL_FRAMES, LEVEL_HOURS, SPECIAL_FRAMES } from '../../lib/progress';
import { accountCall } from '../account';
import { t } from '../i18n';

export default function FramesScreen({ account, goBack, onAccount }) {
  const [msg, setMsg] = useState(null);
  const level = account.level;
  const specials = account.achievements.filter((a) => a.frame);
  const tags = account.achievements.filter((a) => a.earned);

  async function save(extra) {
    setMsg(null);
    const r = await accountCall('profile', extra);
    if (r.status === 'ok' && r.account) {
      success();
      onAccount(r.account);
    } else {
      warn();
      setMsg(r.message || t('Something went wrong. Please try again.'));
    }
  }

  const tile = (key, content, label, sub, unlocked, selected, onPress) => (
    <Pressable
      key={key}
      disabled={!unlocked}
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !unlocked }}
      accessibilityLabel={label}
      style={[s.card, { width: '100%', alignItems: 'center', padding: 12, borderWidth: selected ? 2 : 1, borderColor: selected ? C.brand : C.line, opacity: unlocked ? 1 : 0.6 }]}
    >
      {content}
      <Text style={{ fontSize: 13.5, fontWeight: '800', color: C.ink, marginTop: 4, textAlign: 'center' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
        {!unlocked ? <Icon name="lock-closed" size={11} color={C.faint} style={{ marginRight: 3 }} /> : null}
        <Text style={{ fontSize: 11.5, color: selected ? C.brand : C.soft, fontWeight: selected ? '800' : '500', textAlign: 'center' }}>{selected ? t('Showing') : sub}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={s.screen}>
      <Header title={t('Frames & tags')} subtitle={t('Level up with hours to unlock fancier frames.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        {msg ? <Note tone="danger" icon="alert-circle" text={msg} /> : null}

        <Text style={[s.section, { marginBottom: 10 }]}>{t('Your tag')}</Text>
        {tags.length === 0 ? <Note icon="pricetag-outline" text={t('Earn achievements to unlock tags like “Super Rally”.')} /> : null}
        <View style={s.chips}>
          {tags.length ? <Chip label={t('No tag')} selected={!account.tag} onPress={() => save({ tag: '' })} /> : null}
          {tags.map((a) => (
            <Chip key={a.id} label={a.tag} selected={account.tag === a.tag} onPress={() => save({ tag: a.tag })} />
          ))}
        </View>

        <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('Special frames')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {specials.map((a, i) => (
            <FadeIn key={a.id} index={i} style={{ width: '47%' }}>
              {tile(
                a.id,
                <Avatar avatar={account.avatar} nickname={account.nickname} level={level} frame={a.frame} size={60} showLevel={false} />,
                SPECIAL_FRAMES[a.frame].name,
                a.earned ? t('Tap to show') : t(a.desc),
                a.earned,
                account.frame === a.frame,
                () => save({ frame: a.frame })
              )}
            </FadeIn>
          ))}
        </View>

        <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('Level frames')}</Text>
        <Note icon="information-circle" text={t('Your level frame changes by itself as you level up. Level 20 needs 1000 hours!')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {Array.from({ length: 20 }, (_, i) => i + 1).map((lv) => (
            <View key={lv} style={{ width: '47%' }}>
              {tile(
                `lv${lv}`,
                <Avatar avatar={account.avatar} nickname={account.nickname} level={lv} size={60} />,
                `${t('Level {n}', { n: lv })} · ${LEVEL_FRAMES[lv].name}`,
                lv <= level ? (lv === level ? t('Your level') : t('Unlocked')) : t('{n} hours', { n: LEVEL_HOURS[lv] }),
                lv === level,
                lv === level && account.frame === 'level',
                () => save({ frame: 'level' })
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
