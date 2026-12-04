import { useEffect, useState } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { C } from './src/ui';
import { EMPTY_ANSWERS } from './src/data/checklist';
import HomeScreen from './src/screens/HomeScreen';
import ChecklistScreen from './src/screens/ChecklistScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import BrowseScreen from './src/screens/BrowseScreen';
import PlaceScreen from './src/screens/PlaceScreen';
import SafetyScreen from './src/screens/SafetyScreen';
import CoverScreen from './src/screens/CoverScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';
import { EMPTY_PROFILE } from './src/data/profile';
import { fetchNearby } from './src/nearby';

// Saved only on this device: checklist answers, nickname and general location.
// AI answers (chats) are never saved, and the location is never sent to the AI.
const SAVE_KEY = 'rally.checklist.v1';
const PROFILE_KEY = 'rally.profile.v1';

export default function App() {
  const [stack, setStack] = useState([{ name: 'cover' }]);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [nearby, setNearby] = useState({ status: 'none' });
  const [nearbyTry, setNearbyTry] = useState(0);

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

  // Lets the "Try again" button search again after a temporary problem.
  const nearbyWithRetry = { ...nearby, retry: () => setNearbyTry((n) => n + 1) };
  const [answers, setAnswers] = useState(EMPTY_ANSWERS);
  const [result, setResult] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(SAVE_KEY)
      .then((t) => t && setAnswers({ ...EMPTY_ANSWERS, ...JSON.parse(t) }))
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

  const go = (name, params = {}) => setStack((st) => [...st, { name, ...params }]);
  const goBack = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length]);

  const top = stack[stack.length - 1];
  const openPlace = (id) => go('place', { placeId: id });

  let screen;
  if (top.name === 'cover') screen = <CoverScreen onStart={() => setStack([{ name: 'welcome', first: true }])} />;
  else if (top.name === 'welcome')
    screen = (
      <WelcomeScreen
        profile={profile}
        onDone={(p) => {
          saveProfile(p);
          if (top.first) setStack([{ name: 'home' }]);
          else goBack();
        }}
      />
    );
  else if (top.name === 'checklist')
    screen = (
      <ChecklistScreen
        answers={answers}
        setAnswers={updateAnswers}
        goBack={goBack}
        onResults={(r) => {
          if (nearby.status === 'unavailable') setNearbyTry((n) => n + 1);
          setResult(r);
          go('results');
        }}
      />
    );
  else if (top.name === 'results' && result)
    screen = <ResultsScreen result={result} location={profile.location} nearby={nearbyWithRetry} openPlace={openPlace} go={go} goBack={goBack} />;
  else if (top.name === 'browse') screen = <BrowseScreen location={profile.location} nearby={nearbyWithRetry} openPlace={openPlace} goBack={goBack} />;
  else if (top.name === 'place') screen = <PlaceScreen placeId={top.placeId} location={profile.location} nearby={nearbyWithRetry} go={go} goBack={goBack} />;
  else if (top.name === 'safety') screen = <SafetyScreen location={profile.location} goBack={goBack} />;
  else screen = <HomeScreen go={go} profile={profile} editProfile={() => go('welcome')} />;

  const app = (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      {screen}
    </SafeAreaView>
  );

  return (
    <SafeAreaProvider>{Platform.OS === 'web' ? <PhoneFrame>{app}</PhoneFrame> : app}</SafeAreaProvider>
  );
}

// Web only: show the app inside a phone-sized frame (400px wide, full window
// height, centered on a plain background). Expo Go never uses this.
function PhoneFrame({ children }) {
  return (
    <View style={{ flex: 1, height: '100%', backgroundColor: '#E7E3EE', alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 400,
          height: '100%',
          overflow: 'hidden',
          backgroundColor: C.bg,
          boxShadow: '0 0 40px rgba(31, 35, 64, 0.18)',
        }}
      >
        {children}
      </View>
    </View>
  );
}
