import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, C, Chip, Header, Icon, IconText, s } from '../ui';
import { AGE_GROUPS, COMPANY, INTERESTS, SETTINGS, TIMES } from '../data/checklist';
import { t } from '../i18n';
import { findMatches } from '../askAI';

export default function ChecklistScreen({ answers, setAnswers, onResults, goBack }) {
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');

  const toggle = (key, id) =>
    setAnswers({
      ...answers,
      [key]: answers[key].includes(id) ? answers[key].filter((x) => x !== id) : [...answers[key], id],
    });
  const pick = (key, id) => setAnswers({ ...answers, [key]: id });

  // "Start over": clears the answers (keeps the nickname and age group).
  const anyPicked = answers.interests.length || answers.setting || answers.company.length || answers.times.length;
  const startOver = () => setAnswers({ ...answers, interests: [], setting: null, company: [], times: [] });

  const missing = !answers.ageGroup ? 'Pick your age.' : answers.interests.length === 0 ? 'Pick at least one thing you like.' : '';
  const canAsk = !thinking && !missing;

  async function ask() {
    if (!canAsk) return;
    setThinking(true);
    setError('');
    try {
      const result = await findMatches(answers);
      onResults(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setThinking(false);
    }
  }

  return (
    <View style={s.screen}>
      <Header
        title={t('Find my matches')}
        subtitle={t('Answer 5 quick questions. The AI uses only these answers.')}
        onBack={goBack}
        right={
          anyPicked ? (
            <Pressable onPress={startOver} accessibilityRole="button" accessibilityLabel={t('Start over')} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}>
              <Icon name="refresh" size={15} color={C.brand} style={{ marginRight: 4 }} />
              <Text style={{ color: C.brand, fontWeight: '800', fontSize: 13 }}>{t('Start over')}</Text>
            </Pressable>
          ) : null
        }
      />
      <ScrollView contentContainerStyle={s.pad}>

        <Text style={[s.h2, { marginTop: 4 }]}>1. How old are you?</Text>
        <View style={s.chips}>
          {AGE_GROUPS.map((g) => (
            <Chip key={g.id} label={g.label} selected={answers.ageGroup === g.id} onPress={() => pick('ageGroup', g.id)} />
          ))}
        </View>

        <Text style={s.h2}>2. What do you like?</Text>
        <View style={s.chips}>
          {INTERESTS.map((i) => (
            <Chip key={i.id} label={i.label} selected={answers.interests.includes(i.id)} onPress={() => toggle('interests', i.id)} />
          ))}
        </View>

        <Text style={s.h2}>3. Inside or outside?</Text>
        <View style={s.chips}>
          {SETTINGS.map((i) => (
            <Chip key={i.id} label={i.label} selected={answers.setting === i.id} onPress={() => pick('setting', i.id)} />
          ))}
        </View>

        <Text style={s.h2}>4. Who do you want to go with?</Text>
        <View style={s.chips}>
          {COMPANY.map((i) => (
            <Chip key={i.id} label={i.label} selected={answers.company.includes(i.id)} onPress={() => toggle('company', i.id)} />
          ))}
        </View>

        <Text style={s.h2}>5. When are you free?</Text>
        <View style={s.chips}>
          {TIMES.map((i) => (
            <Chip key={i.id} label={i.label} selected={answers.times.includes(i.id)} onPress={() => toggle('times', i.id)} />
          ))}
        </View>

        {missing ? <IconText icon="information-circle-outline" text={missing} style={{ marginTop: 18 }} /> : null}
        {error ? (
          <View style={[s.card, { backgroundColor: C.accentSoft, borderColor: C.accentSoft, marginTop: 16 }]}>
            <IconText icon="cloud-offline-outline" text={error} color={C.ink} size={15} iconColor={C.accent} />
          </View>
        ) : null}

        <Button icon="sparkles" title={thinking ? 'Thinking…' : 'Find my matches'} onPress={ask} disabled={!canAsk} loading={thinking} style={{ marginTop: 20 }} />
      </ScrollView>
    </View>
  );
}
