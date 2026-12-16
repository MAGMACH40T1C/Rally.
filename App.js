import { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { C, Icon, TabBar } from './src/ui';
import { ScreenTransition, success } from './src/feel';
import { t } from './src/i18n';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, applySettings } from './src/settings';
import { accountCall } from './src/account';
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
import ProfileScreen from './src/screens/ProfileScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import FramesScreen from './src/screens/FramesScreen';
import InboxScreen from './src/screens/InboxScreen';
import LogHoursScreen from './src/screens/LogHoursScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import TourScreen from './src/screens/TourScreen';
import TutorialScreen, { TUTORIAL_KEY } from './src/screens/TutorialScreen';
import HoursReportScreen from './src/screens/HoursReportScreen';
import ListingScreen from './src/screens/ListingScreen';
import { POLICY_VERSION } from './src/data/legal';
import { LegalScreen, PolicyGate, SaveAccountScreen, ShareProfileScreen, SignInScreen, SupportScreen, VerifyOrgScreen } from './src/screens/TrustScreens';
import { BanScreen, NewPostScreen, PostDetailScreen, PublicProfileScreen, SponsorPostsScreen, VolunteersScreen } from './src/screens/SponsorScreens';
import { loadMine, placeKey, saveEvents, saveFavorites, saveHidden, saveRatings } from './src/mine';
import { getSummaries } from './src/community';
import { cancelReminders, scheduleReminders } from './src/reminders';
import { EMPTY_PROFILE } from './src/data/profile';
import { fetchNearby } from './src/nearby';
import { useOnline } from './src/online';
import { onNotificationTap } from './src/push';
import { localDay } from './src/Listings';

// Saved only on this device: checklist answers, nickname, account type and general
// location. The location is never sent to the AI and never shown on the profile.
const SAVE_KEY = 'rally.checklist.v1';
const PROFILE_KEY = 'rally.profile.v1';
const TOUR_KEY = 'rally.tour.v1'; // the 3-screen tour was seen
const AGREED_KEY = 'rally.agreed.v1'; // which version of the privacy policy + terms was agreed to

// Each kind of person gets their own bottom tabs. Each tab keeps its own history.
const TABS_FOR = {
  student: [
    { id: 'home', label: 'Home', icon: 'home', root: 'home' },
    { id: 'match', label: 'Match', icon: 'sparkles', root: 'checklist' },
    { id: 'places', label: 'Places', icon: 'location', root: 'browse' },
    { id: 'inbox', label: 'Inbox', icon: 'mail', root: 'inbox' },
    { id: 'profile', label: 'Profile', icon: 'person-circle', root: 'profile' },
  ],
  adult: [
    { id: 'home', label: 'Home', icon: 'home', root: 'home' },
    { id: 'places', label: 'Places', icon: 'location', root: 'browse' },
    { id: 'saved', label: 'Saved', icon: 'heart', root: 'saved' },
    { id: 'inbox', label: 'Inbox', icon: 'mail', root: 'inbox' },
    { id: 'profile', label: 'Profile', icon: 'person-circle', root: 'profile' },
  ],
  sponsor: [
    { id: 'posts', label: 'My posts', icon: 'megaphone', root: 'posts' },
    { id: 'new', label: 'Post', icon: 'add-circle', root: 'new-post' },
    { id: 'volunteers', label: 'Volunteers', icon: 'people', root: 'volunteers' },
    { id: 'inbox', label: 'Inbox', icon: 'mail', root: 'inbox' },
    { id: 'profile', label: 'Profile', icon: 'person-circle', root: 'profile' },
  ],
};
const freshStacks = (tabs) => Object.fromEntries(tabs.map((x) => [x.id, [{ name: x.root }]]));

export default function App() {
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  // phase: 'cover' -> 'welcome' (who you are + the two questions) -> 'app' (tabs)
  const [phase, setPhase] = useState('cover');
  const [tourSeen, setTourSeen] = useState(true);
  const [tutorialSeen, setTutorialSeen] = useState(true);
  const [editing, setEditing] = useState(null); // null | 'basics' | 'role'
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const role = profile.role || 'student';
  const TABS = TABS_FOR[role];
  const [tab, setTab] = useState('home');
  const [stacks, setStacks] = useState(freshStacks(TABS));
  const direction = useRef('tab');

  // Account (server): profile, hours, levels, inbox count, ban.
  const [account, setAccount] = useState(null);
  const [accountStatus, setAccountStatus] = useState({ status: 'loading' });
  const [ban, setBan] = useState(null);
  const [welcomeBusy, setWelcomeBusy] = useState(false);
  const [welcomeProblem, setWelcomeProblem] = useState(null);
  const [listings, setListings] = useState({ status: 'loading', listings: [] });
  const [posts, setPosts] = useState({ status: 'loading', listings: [] });

  const [nearby, setNearby] = useState({ status: 'none' });
  // Offline? Show a clear banner, and refresh everything when back online.
  const [backOnline, setBackOnline] = useState(false);
  const online = useOnline((isOnline) => {
    if (!isOnline) return setBackOnline(false);
    setBackOnline(true);
    setTimeout(() => setBackOnline(false), 2500);
    setNearbyTry((n) => n + 1);
    refreshAllRef.current && refreshAllRef.current();
  });
  const refreshAllRef = useRef(null);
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

  // ---------- start-up ----------
  useEffect(() => {
    Promise.all([
      loadSettings(),
      AsyncStorage.getItem(PROFILE_KEY).catch(() => null),
      AsyncStorage.getItem(SAVE_KEY).catch(() => null),
      loadMine(),
      AsyncStorage.getItem(AGREED_KEY).catch(() => null),
      AsyncStorage.getItem(TOUR_KEY).catch(() => null),
      AsyncStorage.getItem(TUTORIAL_KEY).catch(() => null),
    ]).then(([st, p, a, m, agreed, toured, tutored]) => {
      applySettings(st);
      setSettingsState(st);
      setTourSeen(Boolean(toured));
      setTutorialSeen(Boolean(tutored));
      // Not agreed to this version of the privacy policy and terms yet? Ask first.
      // Then the tutorial (right after agreeing), then the short tour.
      if (agreed !== POLICY_VERSION) setPhase('agree');
      else if (!tutored) setPhase('tutorial');
      else if (!toured) setPhase('tour');
      if (p) {
        const prof = { ...EMPTY_PROFILE, ...JSON.parse(p) };
        setProfile(prof);
        const tabs = TABS_FOR[prof.role || 'student'];
        setStacks(freshStacks(tabs));
        setTab(tabs[0].id);
      }
      if (a) {
        const ans = { ...EMPTY_ANSWERS, ...JSON.parse(a) };
        setAnswers(ans);
        if (ans.ageGroup) setAgeFilter(ans.ageGroup);
      }
      setFavorites(m.favorites);
      setEvents(m.events);
      setHidden(m.hidden);
      setMyRatings(m.ratings);
      setReady(true);
    });
  }, []);

  function setSettings(next) {
    applySettings(next);
    setSettingsState(next);
    saveSettings(next);
  }

  // ---------- account ----------
  async function refreshAccount() {
    const r = await accountCall('me');
    setAccountStatus(r);
    if (r.status === 'ok') {
      setAccount(r.account);
      setBan(r.ban || null);
    }
    return r;
  }
  async function loadListings() {
    if (role === 'sponsor' || !profile.location) return;
    const [near, mine] = await Promise.all([accountCall('listings', { location: profile.location, radius: settings.radius }), accountCall('my-signups')]);
    if (near.status !== 'ok') return setListings({ status: near.status, message: near.message, listings: [] });
    const signed = mine.status === 'ok' ? mine.listings : [];
    const ids = new Set(signed.map((l) => l.id));
    const upcomingSigned = signed.filter((l) => l.date >= localDay(0));
    setListings({ status: 'ok', listings: [...upcomingSigned, ...near.listings.filter((l) => !ids.has(l.id))] });
  }
  async function loadPosts() {
    if (role !== 'sponsor') return;
    const r = await accountCall('my-posts');
    setPosts(r.status === 'ok' ? r : { status: r.status, message: r.message, listings: posts.listings });
    if (r.status === 'banned') refreshAccount();
  }
  const refreshAll = () => Promise.all([refreshAccount(), role === 'sponsor' ? loadPosts() : loadListings()]);
  refreshAllRef.current = phase === 'app' ? refreshAll : null;

  useEffect(() => {
    if (phase === 'app' && ready) refreshAll();
  }, [phase, ready, role, profile.location?.label, settings.radius]);

  // Light refresh when switching tabs (new ratings, hours, sign-ups...).
  useEffect(() => {
    if (phase !== 'app') return;
    refreshAccount();
    if (['home', 'places'].includes(tab)) loadListings();
    if (['posts', 'volunteers'].includes(tab)) loadPosts();
  }, [tab]);

  // ---------- trusted places (map) ----------
  useEffect(() => {
    if (nearby.status !== 'ok') return;
    const keys = [...Object.values(nearby.byType).flat().map(placeKey), ...favorites.map((f) => f.key)];
    getSummaries(keys).then((r) => r.ok && setSummaries((old) => ({ ...old, ...r.summaries })));
  }, [nearby, favorites.length]);

  useEffect(() => {
    if (!profile.location || role === 'sponsor' || phase !== 'app') return;
    let alive = true;
    setNearby({ status: 'loading' });
    fetchNearby(profile.location, settings.radius).then((n) => alive && setNearby(n));
    return () => {
      alive = false;
    };
  }, [profile.location?.label, nearbyTry, settings.radius, role, phase]);

  const isHidden = (key) => hidden.includes(key) || Boolean(summaries[key] && (summaries[key].hidden || summaries[key].reportedByMe));
  const base = { ...nearby, retry: () => setNearbyTry((n) => n + 1) };
  const nearbyView =
    nearby.status === 'ok' ? { ...base, byType: Object.fromEntries(Object.entries(nearby.byType).map(([k, l]) => [k, l.filter((p) => !isHidden(placeKey(p)))])) } : base;
  const savedKeys = new Set(favorites.map((f) => f.key));

  function toggleFavorite(place) {
    const next = savedKeys.has(place.key) ? favorites.filter((f) => f.key !== place.key) : [place, ...favorites];
    setFavorites(next);
    saveFavorites(next);
  }
  async function addEvent(event) {
    const reminderIds = settings.reminders ? await scheduleReminders(event) : [];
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
  function rated(key, stars, isNew) {
    const next = { ...myRatings, [key]: stars };
    setMyRatings(next);
    saveRatings(next);
    if (isNew) {
      setSummaries((old) => {
        const cur = old[key] || { rating: 0, count: 0 };
        const count = cur.count + 1;
        return { ...old, [key]: { ...cur, rating: Math.round(((cur.rating * cur.count + stars) / count) * 10) / 10, count } };
      });
    }
  }
  function hidePlace(key) {
    const next = hidden.includes(key) ? hidden : [...hidden, key];
    setHidden(next);
    saveHidden(next);
    if (savedKeys.has(key)) toggleFavorite({ key });
  }

  function updateAnswers(next) {
    setAnswers(next);
    AsyncStorage.setItem(SAVE_KEY, JSON.stringify(next)).catch(() => {});
  }

  // ---------- the first page (and editing it later) ----------
  async function finishWelcome(p, parentEmail) {
    setWelcomeBusy(true);
    setWelcomeProblem(null);
    const r = await accountCall('setup', { role: p.role, nickname: p.nickname, ageGroup: p.ageGroup, termsVersion: POLICY_VERSION, ...(parentEmail ? { parentEmail } : {}) });
    setWelcomeBusy(false);
    // A rule problem (like a nickname that isn't allowed, or the parent email
    // couldn't be sent): stay and show it.
    if (['error', 'needs_parent', 'email_not_set_up'].includes(r.status)) return setWelcomeProblem(r.message);
    setAccountStatus(r);
    if (r.status === 'ok') {
      setAccount(r.account);
      setBan(r.ban || null);
    }
    const roleChanged = p.role !== profile.role;
    setProfile(p);
    AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(p)).catch(() => {});
    updateAnswers({ ...answers, nickname: p.nickname, ageGroup: p.ageGroup || answers.ageGroup });
    if (p.ageGroup) setAgeFilter(p.ageGroup);
    if (roleChanged || phase !== 'app') {
      const tabs = TABS_FOR[p.role];
      setStacks(freshStacks(tabs));
      setTab(tabs[0].id);
      setListings({ status: 'loading', listings: [] });
      setPosts({ status: 'loading', listings: [] });
    }
    direction.current = 'tab';
    setEditing(null);
    setPhase('app');
    success();
  }

  // Signed in on this device with an email: bring back nickname and account type,
  // then ask for the ZIP or city again (that never leaves the device).
  function signedIn(a) {
    setAccount(a);
    setAccountStatus({ status: 'ok' });
    setProfile({ ...EMPTY_PROFILE, role: a.role, nickname: a.nickname, ageGroup: a.ageGroup || '', location: null });
    direction.current = 'back';
    setPhase('welcome');
  }

  async function deleteAccount() {
    await accountCall('delete');
    await AsyncStorage.multiRemove([PROFILE_KEY, SAVE_KEY]).catch(() => {});
    setAccount(null);
    setProfile(EMPTY_PROFILE);
    setAnswers(EMPTY_ANSWERS);
    setEditing(null);
    setPhase('welcome');
  }

  // Tapping a push notification opens the right screen.
  useEffect(
    () =>
      onNotificationTap((data) => {
        if (data.screen === 'inbox') go('inbox');
        else if (data.screen === 'listing') go('browse');
      }),
    [tab, role]
  );

  // ---------- navigation ----------
  const TAB_FOR_ROOT = Object.fromEntries(TABS.map((x) => [x.root, x.id]));
  const stack = stacks[tab] || [{ name: TABS[0].root }];
  const top = stack[stack.length - 1];

  function selectTab(id) {
    direction.current = 'tab';
    if (id === tab) setStacks((st) => ({ ...st, [id]: st[id].slice(0, 1) }));
    else setTab(id);
  }
  // A tab's main screen opens that tab. Anything else opens on top of this tab.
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

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase !== 'app') return false;
      if (editing) {
        setEditing(null);
        return true;
      }
      if (stack.length > 1) {
        goBack();
        return true;
      }
      if (tab !== TABS[0].id) {
        selectTab(TABS[0].id);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [phase, editing, stack.length, tab, role]);

  const backIfAny = stack.length > 1 ? goBack : undefined;
  const onAccount = (a) => a && setAccount(a);
  const sponsorPostsUpdated = (r) => (r && r.status === 'ok' && r.listings ? setPosts(r) : loadPosts());

  // ---------- which screen ----------
  function screenFor(top) {
    switch (top.name) {
      case 'checklist':
        return (
          <ChecklistScreen
            answers={answers}
            setAnswers={updateAnswers}
            goBack={backIfAny}
            onResults={(r) => {
              if (answers.ageGroup) setAgeFilter(answers.ageGroup);
              if (['unavailable', 'unavailable_online'].includes(nearby.status)) setNearbyTry((n) => n + 1);
              success();
              setResult(r);
              go('results');
            }}
          />
        );
      case 'results':
        return result ? <ResultsScreen result={result} location={profile.location} nearby={nearbyView} openPlace={(id) => go('place', { placeId: id })} go={go} goBack={goBack} /> : null;
      case 'browse':
        return (
          <BrowseScreen
            location={profile.location}
            nearby={nearbyView}
            openPlace={(id) => go('place', { placeId: id })}
            goBack={backIfAny}
            ageFilter={ageFilter}
            setAgeFilter={setAgeFilter}
            role={role}
            listings={listings}
            openListing={(l) => go('listing', { listing: l })}
            radius={settings.radius}
            openSettings={() => go('settings')}
            openRealPlace={(place) => go('real-place', { place })}
          />
        );
      case 'place':
        return (
          <PlaceScreen
            placeId={top.placeId}
            location={profile.location}
            nearby={nearbyView}
            go={go}
            goBack={goBack}
            openRealPlace={(place) => go('real-place', { place })}
            summaries={summaries}
            savedKeys={savedKeys}
          />
        );
      case 'real-place':
        return (
          <RealPlaceScreen
            place={top.place}
            summary={summaries[top.place.key]}
            myRating={myRatings[top.place.key]}
            onRated={rated}
            onSummary={(key, sum) => sum && setSummaries((old) => ({ ...old, [key]: sum }))}
            isFavorite={savedKeys.has(top.place.key)}
            onToggleFavorite={toggleFavorite}
            onAddEvent={addEvent}
            onReported={hidePlace}
            goBack={goBack}
          />
        );
      case 'saved':
        return (
          <SavedScreen
            favorites={favorites.filter((f) => !isHidden(f.key))}
            events={events}
            openRealPlace={(place) => go('real-place', { place })}
            onRemoveFavorite={toggleFavorite}
            onRemoveEvent={removeEvent}
            goBack={backIfAny}
          />
        );
      case 'safety':
        return <SafetyScreen location={profile.location} goBack={backIfAny} />;
      case 'listing':
        return <ListingScreen listing={top.listing} role={role} goBack={goBack} go={go} onChanged={() => Promise.all([loadListings(), refreshAccount()])} />;
      case 'inbox':
        return <InboxScreen onSeen={() => setAccount((a) => (a ? { ...a, unread: 0 } : a))} />;
      case 'profile':
        return <ProfileScreen account={account} accountStatus={accountStatus} profile={profile} role={role} go={go} refresh={refreshAll} onAccount={onAccount} />;
      case 'edit-profile':
        return account ? <EditProfileScreen account={account} goBack={goBack} onAccount={onAccount} /> : null;
      case 'frames':
        return account ? <FramesScreen account={account} goBack={goBack} onAccount={onAccount} /> : null;
      case 'log-hours':
        return (
          <LogHoursScreen
            listingId={top.listingId}
            goBack={goBack}
            go={go}
            onAccount={(a) => {
              onAccount(a);
              loadListings();
            }}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            settings={settings}
            setSettings={setSettings}
            account={account}
            role={role}
            goBack={goBack}
            onHideRating={async (v) => {
              setAccount((a) => (a ? { ...a, hideRating: v } : a));
              const r = await accountCall('profile', { hideRating: v });
              if (r.status === 'ok') setAccount(r.account);
            }}
            editBasics={() => setEditing('basics')}
            go={go}
            onAccount={onAccount}
            location={profile.location}
            showTour={() => {
              direction.current = 'up';
              setPhase('tour');
            }}
            switchRole={() => setEditing('role')}
            deleteAccount={deleteAccount}
          />
        );
      case 'save-account':
        return account ? <SaveAccountScreen account={account} goBack={goBack} onAccount={onAccount} /> : null;
      case 'verify-org':
        return account ? <VerifyOrgScreen account={account} goBack={goBack} onAccount={onAccount} /> : null;
      case 'hours-report':
        return account ? <HoursReportScreen account={account} goBack={goBack} /> : null;
      case 'share-profile':
        return account ? <ShareProfileScreen account={account} goBack={goBack} onChanged={refreshAccount} /> : null;
      case 'tutorial':
        return <TutorialScreen role={role} goBack={goBack} firstTime={Boolean(top.firstTime)} />;
      case 'support':
        return <SupportScreen goBack={goBack} go={go} />;
      case 'legal':
        return <LegalScreen doc={top.doc} goBack={goBack} />;
      case 'public-profile':
        return <PublicProfileScreen person={top.person} goBack={goBack} />;
      // Sponsors
      case 'posts':
        return <SponsorPostsScreen account={account} posts={posts} reload={loadPosts} go={go} />;
      case 'new-post':
        return (
          <NewPostScreen
            account={account}
            go={go}
            goBack={backIfAny}
            onPosted={() => {
              success();
              loadPosts();
              refreshAccount();
              go('posts');
            }}
            onBanned={(r) => setBan(r.ban)}
          />
        );
      case 'volunteers':
        return <VolunteersScreen posts={posts} reload={loadPosts} onPosts={sponsorPostsUpdated} go={go} />;
      case 'post-detail':
        return <PostDetailScreen listing={(posts.listings || []).find((l) => l.id === top.listingId)} goBack={goBack} go={go} onPosts={sponsorPostsUpdated} />;
      default:
        return (
          <HomeScreen
            go={go}
            profile={profile}
            nearby={nearbyView}
            events={events}
            account={account}
            role={role}
            listings={listings}
            reloadListings={() => Promise.all([loadListings(), refreshAccount()])}
            onAccount={onAccount}
            editProfile={() => setEditing('basics')}
          />
        );
    }
  }

  let screen = null;
  let showTabs = false;
  if (!ready) screen = <View style={{ flex: 1, backgroundColor: C.brand }} />;
  else if (phase === 'agree')
    screen = (
      <PolicyGate
        onAgree={() => {
          AsyncStorage.setItem(AGREED_KEY, POLICY_VERSION).catch(() => {});
          success();
          direction.current = 'up';
          setPhase(!tutorialSeen ? 'tutorial' : tourSeen ? 'cover' : 'tour');
        }}
      />
    );
  else if (phase === 'tutorial')
    screen = (
      <TutorialScreen
        role={profile.role || null}
        firstTime
        goBack={() => {
          setTutorialSeen(true);
          direction.current = 'up';
          setPhase(!tourSeen ? 'tour' : profile.role && profile.nickname && profile.location ? 'app' : 'cover');
        }}
      />
    );
  else if (phase === 'tour')
    screen = (
      <TourScreen
        onDone={() => {
          AsyncStorage.setItem(TOUR_KEY, '1').catch(() => {});
          setTourSeen(true);
          direction.current = 'up';
          // From Settings → Show the tour again: go back into the app.
          setPhase(profile.role && profile.nickname && profile.location ? 'app' : 'cover');
        }}
      />
    );
  else if (phase === 'cover')
    screen = (
      <CoverScreen
        onStart={() => {
          direction.current = 'up';
          // Already set up on this device? Go straight in.
          setPhase(profile.role && profile.nickname && profile.location ? 'app' : 'welcome');
        }}
      />
    );
  else if (phase === 'signin')
    screen = (
      <SignInScreen
        goBack={() => {
          direction.current = 'back';
          setPhase('welcome');
        }}
        onSignedIn={signedIn}
      />
    );
  else if (phase === 'welcome' || editing)
    screen = (
      <WelcomeScreen
        key={`${profile.role}|${profile.nickname}`}
        profile={editing === 'role' ? { ...profile, role: '' } : profile}
        onDone={finishWelcome}
        saving={welcomeBusy}
        problem={welcomeProblem}
        parentDone={Boolean(account && account.role === 'student' && account.ageGroup === '11-12')}
        onSignIn={
          editing
            ? null
            : () => {
                direction.current = 'forward';
                setWelcomeProblem(null);
                setPhase('signin');
              }
        }
      />
    );
  else if (ban) screen = <BanScreen ban={ban} />;
  else {
    showTabs = true;
    screen = screenFor(top);
  }

  // A new key when the screen (or the colors / language) changes, so it animates in.
  const screenKey = `${phase}|${editing}|${tab}|${stack.length}|${top.name}|${top.placeId || top.listingId || ''}|${top.place?.key || top.listing?.id || ''}|${settings.theme}|${settings.language}`;
  const tabs = TABS.map((x) => ({ ...x, label: t(x.label), badge: x.id === 'inbox' && account ? account.unread : 0 }));
  const dark = Boolean(C.dark);
  const edge = phase === 'cover' || !ready ? C.grad[0] : C.bg;

  const app = (
    <SafeAreaView key={`${settings.theme}|${settings.language}`} style={{ flex: 1, backgroundColor: edge }} edges={['top', 'left', 'right']}>
      <StatusBar style={phase === 'cover' || dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {!online && phase === 'app' ? <OfflineBanner /> : null}
        {backOnline && phase === 'app' ? <OfflineBanner back /> : null}
        <ScreenTransition key={screenKey} direction={direction.current}>
          {screen}
        </ScreenTransition>
      </View>
      {showTabs ? <TabBar tabs={tabs} active={tab} onSelect={selectTab} /> : <BottomInset color={phase === 'cover' ? C.grad[2] : C.bg} />}
    </SafeAreaView>
  );

  return <SafeAreaProvider>{Platform.OS === 'web' ? <PhoneFrame>{app}</PhoneFrame> : app}</SafeAreaProvider>;
}

// "You're offline" (or "Back online") strip at the top of the screen.
function OfflineBanner({ back }) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 14, backgroundColor: back ? C.green : C.ink }}
    >
      <Icon name={back ? 'cloud-done-outline' : 'cloud-offline-outline'} size={17} color="#fff" style={{ marginRight: 8 }} />
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13.5, flexShrink: 1 }}>
        {back ? t('Back online') : t('You’re offline. Rally will update when you’re back online.')}
      </Text>
    </View>
  );
}

function BottomInset({ color }) {
  return <SafeAreaView edges={['bottom']} style={{ backgroundColor: color }} />;
}

// Web only: show the app inside a phone-sized frame (400px wide).
function PhoneFrame({ children }) {
  return (
    <View style={{ flex: 1, height: '100%', backgroundColor: C.dark ? '#08090C' : '#EDE6E0', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 400, height: '100%', overflow: 'hidden', backgroundColor: C.bg, boxShadow: '0 0 40px rgba(31, 25, 21, 0.16)' }}>{children}</View>
    </View>
  );
}
