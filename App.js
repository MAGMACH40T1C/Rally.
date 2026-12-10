import { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { C, TabBar } from './src/ui';
import { ScreenTransition, success } from './src/feel';
import { EMPTY_ANSWERS } from './src/data/checklist';
import HomeScreen from './src/screens/HomeScreen';
import ChecklistScreen from './src/screens/ChecklistScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import BrowseScreen from './src/screens/BrowseScreen';
import PlaceScreen from './src/screens/PlaceScreen';
import SafetyScreen from './src/screens/SafetyScreen';
import CoverScreen from './src/screens/CoverScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import RealPlaceScreen from './src/screens/RealPlaceScreen';
import SavedScreen from './src/screens/SavedScreen';
import { loadMine, placeKey, saveEvents, saveFavorites, saveHidden, saveRatings } from './src/mine';
import { getSummaries } from './src/community';
import { cancelReminders, scheduleReminders } from './src/reminders';
import { EMPTY_PROFILE } from './src/data/profile';
import { fetchNearby } from './src/nearby';

// Saved only on this device: checklist answers, nickname and general location.
// AI answers (chats) are never saved, and the location is never sent to the AI.
const SAVE_KEY = 'rally.checklist.v1';
const PROFILE_KEY = 'rally.profile.v1';

// The bottom tabs. Each tab keeps its own history of screens.
const TABS = [
  { id: 'home', label: 'Home', icon: 'home', root: 'home' },
  { id: 'match', label: 'Match', icon: 'sparkles', root: 'checklist' },
  { id: 'places', label: 'Places', icon: 'location', root: 'browse' },
  { id: 'saved', label: 'Saved', icon: 'heart', root: 'saved' },
  { id: 'safety', label: 'Safety', icon: 'shield-checkmark', root: 'safety' },
];
const TAB_FOR_ROOT = Object.fromEntries(TABS.map((t) => [t.root, t.id]));
const FRESH_STACKS = Object.fromEntries(TABS.map((t) => [t.id, [{ name: t.root }]]));

export default function App() {
  // phase: 'cover' -> 'welcome' (the two questions) -> 'app' (tabs)
  const [phase, setPhase] = useState('cover');
  const [editingProfile, setEditingProfile] = useState(false);
  const [tab, setTab] = useState('home');
  const [stacks, setStacks] = useState(FRESH_STACKS);
  const direction = useRef('tab');

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [nearby, setNearby] = useState({ status: 'none' });
  const [nearbyTry, setNearbyTry] = useState(0);
  const [answers, setAnswers] = useState(EMPTY_ANSWERS);
  const [result, setResult] = useState(null);

  // Saved on this device only: favorites, volunteer days, places I reported.
  const [favorites, setFavorites] = useState([]);
  const [events, setEvents] = useState([]);
  const [hidden, setHidden] = useState([]);
  const [myRatings, setMyRatings] = useState({});
  const [summaries, setSummaries] = useState({});
  const [ageFilter, setAgeFilter] = useState(null);

  useEffect(() => {
    loadMine().then((m) => {
      setFavorites(m.favorites);
      setEvents(m.events);
      setHidden(m.hidden);
      setMyRatings(m.ratings);
    });
  }, []);

  // Ratings + "reported" flags for the real places on screen.
  useEffect(() => {
    if (nearby.status !== 'ok') return;
    const keys = [
      ...Object.values(nearby.byType).flat().map(placeKey),
      ...favorites.map((f) => f.key),
    ];
    getSummaries(keys).then((r) => r.ok && setSummaries((old) => ({ ...old, ...r.summaries })));
  }, [nearby, favorites.length]);

  // Places reported by me, or by 2+ people, are hidden.
  const isHidden = (key) => hidden.includes(key) || Boolean(summaries[key] && (summaries[key].hidden || summaries[key].reportedByMe));
  const nearbyView =
    nearby.status === 'ok'
      ? { ...nearbyWithRetryBase(), byType: Object.fromEntries(Object.entries(nearby.byType).map(([t, l]) => [t, l.filter((p) => !isHidden(placeKey(p)))])) }
      : nearbyWithRetryBase();
  function nearbyWithRetryBase() {
    return { ...nearby, retry: () => setNearbyTry((n) => n + 1) };
  }
  const savedKeys = new Set(favorites.map((f) => f.key));

  function toggleFavorite(place) {
    const next = savedKeys.has(place.key) ? favorites.filter((f) => f.key !== place.key) : [place, ...favorites];
    setFavorites(next);
    saveFavorites(next);
  }
  async function addEvent(event) {
    const reminderIds = await scheduleReminders(event);
    const next = [...events, { ...event, reminderIds }];
    setEvents(next);
    saveEvents(next);
  }
  function removeEvent(id) {
    const e = events.find((x) => x.id === id);
    if (e) cancelReminders(e.reminderIds);
    const next = events.filter((x) => x.id !== id);
    setEvents(next);
    saveEvents(next);
  }
  // Remembers my stars, and updates the average right away.
  function rated(key, stars, isNew) {
    const next = { ...myRatings, [key]: stars };
    setMyRatings(next);
    saveRatings(next);
    if (isNew) {
      setSummaries((old) => {
        const cur = old[key] || { rating: 0, count: 0 };
        const count = cur.count + 1;
        const rating = Math.round(((cur.rating * cur.count + stars) / count) * 10) / 10;
        return { ...old, [key]: { ...cur, rating, count } };
      });
    }
  }
  function hidePlace(key) {
    const next = hidden.includes(key) ? hidden : [...hidden, key];
    setHidden(next);
    saveHidden(next);
    if (savedKeys.has(key)) toggleFavorite({ key });
  }

  // Real places near the student's ZIP or city (not saved; asked again each time).
  useEffect(() => {
    if (!profile.location) return;
    let alive = true;
    setNearby({ status: 'loading' });
    fetchNearby(profile.location).then((n) => alive && setNearby(n));
    return () => {
      alive = false;
    };
  }, [profile.location?.label, nearbyTry]);


  useEffect(() => {
    AsyncStorage.getItem(SAVE_KEY)
      .then((t) => {
        if (!t) return;
        const a = { ...EMPTY_ANSWERS, ...JSON.parse(t) };
        setAnswers(a);
        if (a.ageGroup) setAgeFilter(a.ageGroup); // Places starts filtered to your age
      })
      .catch(() => {});
    AsyncStorage.getItem(PROFILE_KEY)
      .then((t) => t && setProfile({ ...EMPTY_PROFILE, ...JSON.parse(t) }))
      .catch(() => {});
  }, []);

  function saveProfile(next) {
    setProfile(next);
    // The nickname also goes into the checklist, so the AI can say "Nice choices, Sky!"
    updateAnswers({ ...answers, nickname: next.nickname });
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(next)).catch(() => {});
  }

  function updateAnswers(next) {
    setAnswers(next);
    AsyncStorage.setItem(SAVE_KEY, JSON.stringify(next)).catch(() => {});
  }

  const stack = stacks[tab];
  const top = stack[stack.length - 1];

  function selectTab(id) {
    direction.current = 'tab';
    if (id === tab) {
      // Tapping the tab you're on goes back to its first screen, like real apps.
      setStacks((st) => ({ ...st, [id]: st[id].slice(0, 1) }));
    } else {
      setTab(id);
    }
  }

  // A button that opens a tab's main screen goes straight to it (the tab bar
  // itself remembers where you were). Anything else opens on top.
  function go(name, params = {}) {
    const rootTab = TAB_FOR_ROOT[name];
    if (rootTab) {
      direction.current = 'tab';
      setStacks((st) => ({ ...st, [rootTab]: st[rootTab].slice(0, 1) }));
      setTab(rootTab);
      return;
    }
    direction.current = 'forward';
    setStacks((st) => ({ ...st, [tab]: [...st[tab], { name, ...params }] }));
  }

  function goBack() {
    direction.current = 'back';
    setStacks((st) => ({ ...st, [tab]: st[tab].length > 1 ? st[tab].slice(0, -1) : st[tab] }));
  }

  // Android back button: back within the tab, then back to Home.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase !== 'app') return false;
      if (editingProfile) {
        setEditingProfile(false);
        return true;
      }
      if (stack.length > 1) {
        goBack();
        return true;
      }
      if (tab !== 'home') {
        selectTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [phase, editingProfile, stack.length, tab]);

  const openPlace = (id) => go('place', { placeId: id });
  const openRealPlace = (place) => go('real-place', { place });
  const backIfAny = stack.length > 1 ? goBack : undefined;

  let screen;
  let showTabs = false;
  if (phase === 'cover') {
    screen = <CoverScreen onStart={() => setPhase('welcome')} />;
  } else if (phase === 'welcome' || editingProfile) {
    screen = (
      <WelcomeScreen
        profile={profile}
        onDone={(p) => {
          saveProfile(p);
          direction.current = 'tab';
          setEditingProfile(false);
          setPhase('app');
        }}
      />
    );
  } else {
    showTabs = true;
    if (top.name === 'checklist')
      screen = (
        <ChecklistScreen
          answers={answers}
          setAnswers={updateAnswers}
          goBack={backIfAny}
          onResults={(r) => {
            if (answers.ageGroup) setAgeFilter(answers.ageGroup);
            if (nearby.status === 'unavailable' || nearby.status === 'unavailable_online') setNearbyTry((n) => n + 1);
            success();
            setResult(r);
            go('results');
          }}
        />
      );
    else if (top.name === 'results' && result)
      screen = <ResultsScreen result={result} location={profile.location} nearby={nearbyView} openPlace={openPlace} go={go} goBack={goBack} />;
    else if (top.name === 'browse')
      screen = (
        <BrowseScreen
          location={profile.location}
          nearby={nearbyView}
          openPlace={openPlace}
          goBack={backIfAny}
          ageFilter={ageFilter}
          setAgeFilter={setAgeFilter}
        />
      );
    else if (top.name === 'place')
      screen = (
        <PlaceScreen
          placeId={top.placeId}
          location={profile.location}
          nearby={nearbyView}
          go={go}
          goBack={goBack}
          openRealPlace={openRealPlace}
          summaries={summaries}
          savedKeys={savedKeys}
        />
      );
    else if (top.name === 'real-place')
      screen = (
        <RealPlaceScreen
          place={top.place}
          summary={summaries[top.place.key]}
          myRating={myRatings[top.place.key]}
          onRated={rated}
          isFavorite={savedKeys.has(top.place.key)}
          onToggleFavorite={toggleFavorite}
          onAddEvent={addEvent}
          onReported={hidePlace}
          goBack={goBack}
        />
      );
    else if (top.name === 'saved')
      screen = (
        <SavedScreen
          favorites={favorites.filter((f) => !isHidden(f.key))}
          events={events}
          openRealPlace={openRealPlace}
          onRemoveFavorite={toggleFavorite}
          onRemoveEvent={removeEvent}
        />
      );
    else if (top.name === 'safety') screen = <SafetyScreen location={profile.location} goBack={backIfAny} />;
    else
      screen = (
        <HomeScreen
          go={go}
          profile={profile}
          nearby={nearbyView}
          events={events}
          editProfile={() => setEditingProfile(true)}
        />
      );
  }

  // A new key each time the screen changes, so it slides or fades in.
  const screenKey = `${phase}|${editingProfile}|${tab}|${stack.length}|${top.name}|${top.placeId || ''}|${top.place?.key || ''}`;

  const app = (
    <SafeAreaView style={{ flex: 1, backgroundColor: phase === 'cover' ? C.brand : C.bg }} edges={['top', 'left', 'right']}>
      <StatusBar style={phase === 'cover' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <ScreenTransition key={screenKey} direction={direction.current}>
          {screen}
        </ScreenTransition>
      </View>
      {showTabs ? <TabBar tabs={TABS} active={tab} onSelect={selectTab} /> : <BottomInset color={phase === 'cover' ? C.brand : C.bg} />}
    </SafeAreaView>
  );

  return (
    <SafeAreaProvider>{Platform.OS === 'web' ? <PhoneFrame>{app}</PhoneFrame> : app}</SafeAreaProvider>
  );
}

// Fills the phone's bottom edge when there's no tab bar.
function BottomInset({ color }) {
  return <SafeAreaView edges={['bottom']} style={{ backgroundColor: color }} />;
}

// Web only: show the app inside a phone-sized frame (400px wide, full window
// height, centered on a plain background). Expo Go never uses this.
function PhoneFrame({ children }) {
  return (
    <View style={{ flex: 1, height: '100%', backgroundColor: '#E6EAEF', alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 400,
          height: '100%',
          overflow: 'hidden',
          backgroundColor: C.bg,
          boxShadow: '0 0 40px rgba(15, 27, 45, 0.14)',
        }}
      >
        {children}
      </View>
    </View>
  );
}
