import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Button, C, IconText, s } from '../ui';
import { checkLocation, nicknameProblem } from '../data/profile';

// The two start questions: nickname and general location.
export default function WelcomeScreen({ profile, onDone }) {
  const [nickname, setNickname] = useState(profile.nickname || '');
  const [place, setPlace] = useState(profile.location?.label || '');
  const [tried, setTried] = useState(false);

  const nickError = nickname.trim() ? nicknameProblem(nickname.trim()) : 'Please pick a nickname.';
  const loc = checkLocation(place);
  const canGo = !nickError && !loc.problem;

  function next() {
    setTried(true);
    if (canGo) onDone({ nickname: nickname.trim(), location: loc.location });
  }

  const input = [s.card, { fontSize: 17, marginBottom: 6, color: C.ink, paddingVertical: 14 }];
  const err = (t) => <IconText icon="alert-circle" text={t} color={C.accent} bold style={{ marginTop: 6 }} />;

  return (
    <ScrollView style={s.screen} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={[s.section, { marginTop: 16 }]}>Welcome to Rally.</Text>
      <Text style={[s.h1, { marginTop: 6 }]}>Let’s get you set up</Text>

      <Text style={s.h2}>What do you want to be called?</Text>
      <TextInput
        value={nickname}
        onChangeText={setNickname}
        placeholder="A nickname, like “Sky”"
        placeholderTextColor={C.faint}
        autoCorrect={false}
        autoComplete="off"
        maxLength={20}
        style={input}
      />
      <IconText icon="lock-closed-outline" text="Nicknames only. Please don’t use your real name." />
      {tried && nickError ? err(nickError) : null}

      <Text style={s.h2}>What is your general location?</Text>
      <TextInput
        value={place}
        onChangeText={setPlace}
        placeholder="ZIP code, or City, State"
        placeholderTextColor={C.faint}
        autoCorrect={false}
        autoComplete="off"
        textContentType="none"
        maxLength={40}
        style={input}
        onSubmitEditing={next}
      />
      <IconText
        icon="shield-checkmark-outline"
        text="Like 10001, or Austin, TX. Never type your home address. It’s only used to find real places near you, and is never sent to the AI."
      />
      {tried && loc.problem ? err(loc.problem) : null}

      <View style={{ height: 12 }} />
      <Button title="Continue" icon="arrow-forward" onPress={next} />
    </ScrollView>
  );
}
