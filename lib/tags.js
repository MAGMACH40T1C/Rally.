// tags.js — the fixed list of tags people can add to a place after rating it.
// Only these words can be picked (no typing), so nobody can write anything
// unkind or personal. Shared by the server and the app.
const PLACE_TAGS = [
  { id: 'great', label: 'Great', icon: 'thumbs-up', good: true },
  { id: 'fun', label: 'Fun', icon: 'happy', good: true },
  { id: 'friendly', label: 'Friendly people', icon: 'people', good: true },
  { id: 'organized', label: 'Well organized', icon: 'checkmark-done', good: true },
  { id: 'beginners', label: 'Good for first-timers', icon: 'leaf', good: true },
  { id: 'learned', label: 'Learned a lot', icon: 'bulb', good: true },
  { id: 'safe', label: 'Felt safe', icon: 'shield-checkmark', good: true },
  { id: 'boring', label: 'Boring', icon: 'bed', good: false },
  { id: 'disorganized', label: 'Disorganized', icon: 'shuffle', good: false },
  { id: 'crowded', label: 'Too crowded', icon: 'people-circle', good: false },
  { id: 'hard', label: 'Too hard', icon: 'barbell', good: false },
  { id: 'bad', label: 'Bad', icon: 'thumbs-down', good: false },
];
const MAX_TAGS = 5;
module.exports = { PLACE_TAGS, MAX_TAGS };
