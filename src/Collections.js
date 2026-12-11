// Collections.js — lists of every tag and every profile frame, with how to get
// each one. Shown folded up, with a button to show or hide the full list.
import { Pressable, Text, View } from 'react-native';
import { C, Icon, s } from './ui';
import { FadeIn, tap } from './feel';
import Avatar, { TagPill } from './Avatar';
import { LEVEL_FRAMES, LEVEL_HOURS, SPECIAL_FRAMES } from '../lib/progress';
import { t } from './i18n';

// A card with a short summary and a "Show / Hide" button for the full list.
export function Collapsible({ title, summary, open, onToggle, showLabel, hideLabel, right, children }) {
  return (
    <View style={{ marginTop: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={s.section}>{title}</Text>
        {right}
      </View>
      <View style={s.group}>
        <View style={[s.row, !open && { borderBottomWidth: 0 }]}>
          <Text style={{ flex: 1, fontSize: 14, color: C.ink, lineHeight: 20 }}>{summary}</Text>
        </View>
        {open ? children : null}
        <Pressable
          onPress={() => {
            tap();
            onToggle();
          }}
          accessibilityRole="button"
          accessibilityLabel={open ? hideLabel : showLabel}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line }, pressed && { backgroundColor: C.brandSoft }]}
        >
          <Text style={{ color: C.brand, fontWeight: '800', fontSize: 14.5, marginRight: 4 }}>{open ? hideLabel : showLabel}</Text>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={17} color={C.brand} />
        </Pressable>
      </View>
    </View>
  );
}

function ListRow({ left, title, how, earned, chosen, index }) {
  return (
    <FadeIn index={index}>
      <View style={[s.row, chosen && { backgroundColor: '#FFF7DD' }]}>
        {left}
        <View style={{ flex: 1, marginLeft: left ? 10 : 0 }}>
          {typeof title === 'string' ? <Text style={{ fontSize: 14.5, fontWeight: '800', color: earned ? C.ink : C.soft }}>{title}</Text> : title}
          <Text style={{ fontSize: 12.5, color: C.soft, marginTop: 4, lineHeight: 17 }}>
            <Text style={{ fontWeight: '700', color: earned ? C.green : C.soft }}>{earned ? t('Unlocked') : t('How to get it')}</Text>
            {`: ${how}`}
          </Text>
        </View>
        {earned ? <Icon name={chosen ? 'checkmark-circle' : 'checkmark'} size={20} color={chosen ? '#C8961E' : C.green} /> : <Icon name="lock-closed" size={16} color={C.faint} />}
      </View>
    </FadeIn>
  );
}

// Every tag (from achievements).
export function TagRows({ account }) {
  return account.achievements.map((x, i) => (
    <ListRow key={x.id} index={i} title={<TagPill tag={x.tag} locked={!x.earned} />} how={t(x.desc)} earned={x.earned} chosen={account.tag === x.tag} />
  ));
}

// Every profile frame: 20 level frames (hours) + special frames (achievements).
export function FrameRows({ account }) {
  const specials = account.achievements.filter((a) => a.frame);
  const level = account.level || 1;
  return (
    <>
      <View style={[s.row, { backgroundColor: C.bg, paddingVertical: 8 }]}>
        <Text style={[s.section, { fontSize: 12 }]}>{t('Level frames · from hours')}</Text>
      </View>
      {Array.from({ length: 20 }, (_, i) => i + 1).map((lv) => (
        <ListRow
          key={lv}
          index={lv}
          left={<Avatar avatar={account.avatar} nickname={account.nickname} level={lv} size={38} showLevel={false} />}
          title={`${t('Level {n}', { n: lv })} · ${LEVEL_FRAMES[lv].name}`}
          how={lv === 1 ? t('Everyone starts here.') : t('Volunteer {n} hours in total to reach Level {l}.', { n: LEVEL_HOURS[lv], l: lv })}
          earned={lv <= level}
          chosen={lv === level && (account.frame || 'level') === 'level'}
        />
      ))}
      <View style={[s.row, { backgroundColor: C.bg, paddingVertical: 8 }]}>
        <Text style={[s.section, { fontSize: 12 }]}>{t('Special frames · from achievements')}</Text>
      </View>
      {specials.map((a, i) => (
        <ListRow
          key={a.id}
          index={i}
          left={<Avatar avatar={account.avatar} nickname={account.nickname} level={1} frame={a.frame} size={38} showLevel={false} />}
          title={SPECIAL_FRAMES[a.frame].name}
          how={t('Earn the “{name}” achievement: {desc}', { name: t(a.name), desc: t(a.desc) })}
          earned={a.earned}
          chosen={account.frame === a.frame}
        />
      ))}
    </>
  );
}

// Short summaries for the folded-up cards.
export function tagSummary(account) {
  const n = account.achievements.filter((a) => a.earned).length;
  return t('{a} of {b} tags unlocked.', { a: n, b: account.achievements.length }) + (account.tag ? ` ${t('Showing: {tag}', { tag: account.tag })}` : '');
}
export function frameSummary(account) {
  const level = account.level || 1;
  const next = level < 20 ? t('Next: {name} at {n} hours.', { name: LEVEL_FRAMES[level + 1].name, n: LEVEL_HOURS[level + 1] }) : t('You have every level frame!');
  return `${t('Your frame: {name} (Level {l}).', { name: LEVEL_FRAMES[level].name, l: level })} ${next}`;
}
