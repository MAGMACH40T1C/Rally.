// A short 3-screen tour, shown the first time someone opens Rally
// (and again from Settings → Show the tour again).
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, C, Icon, s } from '../ui';
import { tap } from '../feel';
import { t } from '../i18n';

const PAGES = [
  {
    icon: 'location',
    extra: ['library', 'paw', 'leaf'],
    title: 'Find your place to help',
    text: 'See trusted volunteer places near you, and posts from verified organizations for your age.',
  },
  {
    icon: 'trending-up',
    extra: ['time', 'ribbon', 'star'],
    title: 'Track hours. Level up.',
    text: 'Scan your signed hours sheet or get a sponsor to confirm. Unlock levels, fancy frames and gold tags.',
  },
  {
    icon: 'shield-checkmark',
    extra: ['person', 'lock-closed', 'people'],
    title: 'Safe by design',
    text: 'Nicknames only, no chats, safety-checked posts, and a parent approves kids under 13.',
  },
];

export default function TourScreen({ onDone }) {
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width, 400);
  const [index, setIndex] = useState(0);
  const scroller = useRef(null);
  const last = index === PAGES.length - 1;

  function goTo(i) {
    setIndex(i);
    scroller.current && scroller.current.scrollTo({ x: i * pageWidth, animated: true });
  }

  return (
    <View style={s.screen} onLayout={() => scroller.current && scroller.current.scrollTo({ x: index * pageWidth, animated: false })}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', padding: 16 }}>
        {!last ? (
          <Pressable
            onPress={() => {
              tap();
              onDone();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('Skip the tour')}
            hitSlop={10}
          >
            <Text style={{ color: C.soft, fontWeight: '800', fontSize: 15 }}>{t('Skip')}</Text>
          </Pressable>
        ) : (
          <View style={{ height: 20 }} />
        )}
      </View>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth))}
        onScroll={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / pageWidth);
          if (i !== index && i >= 0 && i < PAGES.length) setIndex(i);
        }}
        scrollEventThrottle={64}
        style={{ flex: 1 }}
      >
        {PAGES.map((p, i) => (
          <View key={p.title} style={{ width: pageWidth, alignItems: 'center', justifyContent: 'center', padding: 28 }} accessibilityLabel={`${t('Step {a} of {b}', { a: i + 1, b: PAGES.length })}: ${t(p.title)}`}>
            <View style={{ width: 230, height: 230, alignItems: 'center', justifyContent: 'center' }}>
              <LinearGradient colors={C.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 170, height: 170, borderRadius: 85, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={p.icon} size={80} color="#fff" />
              </LinearGradient>
              {p.extra.map((icon, k) => {
                const spots = [
                  { top: 6, left: 8 },
                  { top: 18, right: 0 },
                  { bottom: 8, left: 26 },
                ];
                return (
                  <View key={icon} style={[{ position: 'absolute', width: 54, height: 54, borderRadius: 27, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 }, spots[k]]}>
                    <Icon name={icon} size={24} color={C.brand} />
                  </View>
                );
              })}
            </View>
            <Text style={[s.h1, { textAlign: 'center', marginTop: 26 }]}>{t(p.title)}</Text>
            <Text style={[s.body, { textAlign: 'center', fontSize: 16.5, lineHeight: 24, marginTop: 8 }]}>{t(p.text)}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ padding: 20, paddingTop: 0 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 16 }} accessibilityLabel={t('Step {a} of {b}', { a: index + 1, b: PAGES.length })}>
          {PAGES.map((p, i) => (
            <Pressable key={p.title} onPress={() => goTo(i)} accessibilityRole="button" accessibilityLabel={t('Go to step {n}', { n: i + 1 })} hitSlop={6}>
              <View style={{ width: i === index ? 22 : 8, height: 8, borderRadius: 4, marginHorizontal: 4, backgroundColor: i === index ? C.brand : C.line }} />
            </Pressable>
          ))}
        </View>
        <Button title={last ? t('Get started') : t('Next')} icon={last ? 'rocket' : 'arrow-forward'} onPress={() => (last ? onDone() : goTo(index + 1))} />
      </View>
    </View>
  );
}
