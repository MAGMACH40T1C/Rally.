import { ScrollView, Text, View } from 'react-native';
import { C, Header, IconTile, s } from '../ui';
import { nearText } from '../data/profile';

const TIPS = [
  ['people', 'Bring a trusted adult', 'A parent, guardian, or teacher should go with you, or at least know exactly where you are and when you’ll be back.'],
  ['id-card', 'Check the age rules first', 'Every place has its own minimum age. Ask before you go so you’re not turned away.'],
  ['business', 'Stick to real organizations', 'Volunteer with known groups like libraries, food banks, and shelters, never with a stranger you met online.'],
  ['lock-closed', 'Keep your info private', 'Don’t share your home address, phone number, or passwords with people you don’t know. Let your adult handle sign-up forms.'],
  ['eye', 'Stay where people can see you', 'Volunteer in open, public areas. You never have to go somewhere alone with an adult you don’t know.'],
  ['phone-portrait', 'Have a check-in plan', 'Agree on a pickup time and keep your phone charged so you can reach your trusted adult.'],
  ['hand-left', 'It’s OK to say no', 'If anything feels wrong or unsafe, stop, leave, and tell your trusted adult right away.'],
  ['document-text', 'Track your hours', 'Ask the volunteer leader to sign or confirm your hours before you leave, so they count for school.'],
];

export default function SafetyScreen({ location, goBack }) {
  return (
    <View style={s.screen}>
      <Header title="Safety tips" subtitle="Volunteering is best when you feel safe." onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad}>
        {[
          ['checkmark-done', `Check before you go`, `Rally. shows real places from a map, but hours and rules change. Always check with the place and a trusted adult first.`],
          ['car', `Stay close to home`, `Pick places ${nearText(location)} that a trusted adult can easily drive you to and pick you up from.`],
          ...TIPS,
          ['home', 'Keep your location general', 'Rally. only knows your ZIP code or city. It uses it to find real places on a free map, and never sends it to the AI. Never share your home address in any app or chat.'],
        ].map(([icon, title, text]) => (
          <View key={title} style={[s.card, { flexDirection: 'row' }]}>
            <IconTile name={`${icon}-outline`} size={40} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{title}</Text>
              <Text style={[s.body, { marginTop: 4 }]}>{text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
