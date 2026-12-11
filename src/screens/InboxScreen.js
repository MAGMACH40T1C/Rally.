// Inbox: news and ratings from Rally. (No messages between people, for safety.)
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { C, Empty, Header, Icon, Note, Stars, s } from '../ui';
import { FadeIn } from '../feel';
import { accountCall } from '../account';
import { t } from '../i18n';

const LOOK = {
  rating: ['star', 'star'],
  achievement: ['ribbon', 'brand'],
  level: ['trending-up', 'brand'],
  hours: ['time', 'green'],
  ban: ['ban', 'accent'],
  post: ['checkmark-circle', 'green'],
  signup: ['calendar', 'brand'],
  news: ['megaphone', 'brand'],
};

export function timeAgo(at) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return t('just now');
  if (m < 60) return t('{n} min ago', { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return t('{n} h ago', { n: h });
  const d = Math.round(h / 24);
  if (d < 7) return t('{n} d ago', { n: d });
  return new Date(at).toLocaleDateString();
}

export default function InboxScreen({ onSeen }) {
  const [state, setState] = useState({ status: 'loading', messages: [] });
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    const r = await accountCall('inbox');
    setState(r.status === 'ok' ? r : { status: r.status, message: r.message, messages: state.messages });
    if (r.status === 'ok') onSeen && onSeen();
  }
  useEffect(() => {
    load();
  }, []);

  const colorOf = (k) => ({ star: C.star, brand: C.brand, green: C.green, accent: C.accent })[k];
  const bgOf = (k) => ({ star: '#FFF4D6', brand: C.brandSoft, green: C.greenSoft, accent: C.accentSoft })[k];

  return (
    <View style={s.screen}>
      <Header title={t('Inbox')} subtitle={t('News, ratings and updates from Rally.')} />
      <ScrollView
        contentContainerStyle={s.pad}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={C.brand}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        {state.status === 'loading' ? <Text style={s.body}>{t('Loading...')}</Text> : null}
        {state.status !== 'loading' && state.status !== 'ok' ? <Note tone="danger" icon="cloud-offline-outline" text={state.message} /> : null}
        {state.status === 'ok' && state.messages.length === 0 ? <Empty icon="mail-open-outline" title={t('No messages yet')} text={t('Ratings, hours and news will show up here.')} /> : null}
        {state.messages.map((m, i) => {
          const [icon, tone] = LOOK[m.type] || LOOK.news;
          const fresh = state.lastSeen != null ? m.at > state.lastSeen : false;
          return (
            <FadeIn key={m.id} index={i}>
              <View style={[s.card, { flexDirection: 'row', alignItems: 'flex-start' }, m.type === 'ban' && { borderColor: C.accent }]}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: bgOf(tone), alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={m.icon || icon} size={20} color={colorOf(tone)} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text style={{ flex: 1, fontSize: 15.5, fontWeight: '800', color: C.ink }}>{m.title}</Text>
                    {fresh ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent, marginLeft: 6 }} /> : null}
                  </View>
                  {m.stars ? (
                    <View style={{ marginTop: 4 }}>
                      <Stars value={m.stars} size={16} />
                    </View>
                  ) : null}
                  <Text style={[s.body, { fontSize: 14, marginTop: 3 }]}>{m.body}</Text>
                  <Text style={{ fontSize: 12, color: C.faint, marginTop: 6 }}>{timeAgo(m.at)}</Text>
                </View>
              </View>
            </FadeIn>
          );
        })}
      </ScrollView>
    </View>
  );
}
