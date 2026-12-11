// Frames & tags: every level frame (1–20), special frames from achievements, and tags.
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { C, Header, Icon, Note, Row, s } from '../ui';
import { FadeIn, success, tap, warn } from '../feel';
import Avatar, { TagPill } from '../Avatar';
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

        <Text style={[s.section, { marginBottom: 10 }]}>{t('Tags')}</Text>
        <Note icon="pricetag-outline" text={t('Your tag shows in gold under your name for everyone. Unlocked: {a} of {b}. Tap an unlocked tag to show it.', { a: tags.length, b: account.achievements.length })} />
        <View style={s.group}>
          {tags.length ? (
            <Row icon="close-circle-outline" title={t('No tag')} right={<Icon name={!account.tag ? 'radio-button-on' : 'radio-button-off'} size={21} color={C.brand} />} onPress={() => save({ tag: '' })} />
          ) : null}
          {account.achievements.map((a, i, arr) => {
            const on = account.tag === a.tag;
            const body = (
              <View style={[s.row, i === arr.length - 1 && { borderBottomWidth: 0 }, on && { backgroundColor: '#FFF7DD' }]}>
                <View style={{ flex: 1 }}>
                  <TagPill tag={a.tag} locked={!a.earned} />
                  <Text style={{ fontSize: 12.5, color: C.soft, marginTop: 5 }}>
                    {a.earned ? t('Unlocked') : t('How to get it')}: {t(a.desc)}
                  </Text>
                </View>
                {a.earned ? <Icon name={on ? 'radio-button-on' : 'radio-button-off'} size={21} color={on ? '#C8961E' : C.faint} /> : <Icon name="lock-closed" size={16} color={C.faint} />}
              </View>
            );
            return a.earned ? (
              <Pressable key={a.id} onPress={() => { tap(); save({ tag: a.tag }); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={a.tag}>
                {body}
              </Pressable>
            ) : (
              <View key={a.id}>{body}</View>
            );
          })}
        </View>

        <Text style={[s.section, { marginTop: 18, marginBottom: 10 }]}>{t('Special frames')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {specials.map((a, i) => (
            <FadeIn key={a.id} index={i} style={{ width: '47%' }}>
              {tile(
                a.id,
                <Avatar avatar={account.avatar} nickname={account.nickname} level={level} frame={a.frame} size={60} showLevel={false} />,
                SPECIAL_FRAMES[a.frame].name,
                a.earned ? t('Tap to show') : `${t('How to get it')}: ${t(a.desc)}`,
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
                lv <= level ? (lv === level ? t('Your level') : t('Unlocked')) : `${t('How to get it')}: ${t('{n} hours in total', { n: LEVEL_HOURS[lv] })}`,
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
