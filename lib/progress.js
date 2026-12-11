// progress.js — levels, profile frames and achievements.
// Shared by the server (to award them) and the app (to show them).

// Hours needed for each level (index = level). Level 20 = 1000 hours.
const LEVEL_HOURS = [0, 0, 5, 10, 20, 35, 50, 75, 100, 130, 165, 200, 250, 300, 375, 450, 550, 650, 775, 900, 1000];
const MAX_LEVEL = 20;

function levelFor(hours) {
  let level = 1;
  for (let l = 2; l <= MAX_LEVEL; l++) if (hours >= LEVEL_HOURS[l]) level = l;
  return level;
}

// { level, hours, next (hours needed for next level or null), progress 0..1 }
function levelInfo(hours) {
  const level = levelFor(hours);
  const next = level < MAX_LEVEL ? LEVEL_HOURS[level + 1] : null;
  const from = LEVEL_HOURS[level];
  return { level, hours, next, progress: next ? Math.min(1, (hours - from) / (next - from)) : 1 };
}

// Level frames: each level looks more ranked-up than the last.
// ring: gradient colors; deco: decorations; spin/glow: animation for top levels.
const LEVEL_FRAMES = {
  1: { name: 'No frame', ring: null },
  2: { name: 'Bronze', ring: ['#8C5A2B', '#CD7F32', '#E8A867'] },
  3: { name: 'Silver', ring: ['#8E9499', '#C9CED3', '#F2F4F6'] },
  4: { name: 'Gold', ring: ['#B8860B', '#F2C14E', '#FFE08A'] },
  5: { name: 'Gold Double', ring: ['#B8860B', '#F2C14E', '#FFE08A'], double: true },
  6: { name: 'Gold Star', ring: ['#B8860B', '#F2C14E', '#FFE08A'], double: true, deco: { icon: 'star', count: 1, color: '#F2C14E' } },
  7: { name: 'Rose Gold', ring: ['#B76E79', '#E8A0A8', '#F7D1CD'], deco: { icon: 'star', count: 2, color: '#E8A0A8' } },
  8: { name: 'Platinum', ring: ['#7D8A96', '#D8E1E8', '#FFFFFF'], double: true, deco: { icon: 'star', count: 3, color: '#C7D3DD' } },
  9: { name: 'Emerald', ring: ['#0B6E4F', '#2FBF71', '#A7F3C8'], deco: { icon: 'star', count: 3, color: '#2FBF71' } },
  10: { name: 'Sapphire', ring: ['#0B3D91', '#2F6FE0', '#8FC1FF'], deco: { icon: 'diamond', count: 1, color: '#8FC1FF' } },
  11: { name: 'Ruby', ring: ['#7A0A1E', '#D7263D', '#FF8A9A'], deco: { icon: 'diamond', count: 2, color: '#FF8A9A' } },
  12: { name: 'Amethyst', ring: ['#4B1D7A', '#8E44D9', '#D7B4FF'], double: true, deco: { icon: 'diamond', count: 3, color: '#D7B4FF' }, glow: '#8E44D9' },
  13: { name: 'Obsidian Gold', ring: ['#111111', '#3A3A3A', '#F2C14E'], double: true, deco: { icon: 'star', count: 4, color: '#F2C14E' }, glow: '#F2C14E' },
  14: { name: 'Aurora', ring: ['#00C9A7', '#4D8BFF', '#C056F0'], deco: { icon: 'sparkles', count: 3, color: '#7FE7FF' }, glow: '#4D8BFF' },
  15: { name: 'Aurora Crown', ring: ['#00C9A7', '#4D8BFF', '#C056F0'], double: true, crown: true, deco: { icon: 'diamond', count: 2, color: '#7FE7FF' }, glow: '#C056F0' },
  16: { name: 'Diamond', ring: ['#9FE7FF', '#FFFFFF', '#7FD3FF'], double: true, crown: true, deco: { icon: 'diamond', count: 4, color: '#9FE7FF' }, glow: '#7FD3FF' },
  17: { name: 'Shimmering Diamond', ring: ['#7FD3FF', '#FFFFFF', '#B9F2FF', '#7FD3FF'], double: true, crown: true, spin: true, deco: { icon: 'diamond', count: 5, color: '#B9F2FF' }, glow: '#7FD3FF' },
  18: { name: 'Prism', ring: ['#FF4D4D', '#FFB84D', '#FFF34D', '#4DFF88', '#4DB8FF', '#B84DFF', '#FF4D4D'], double: true, crown: true, spin: true, deco: { icon: 'sparkles', count: 5, color: '#FFFFFF' }, glow: '#FFB84D' },
  19: { name: 'Cosmic', ring: ['#1A0B3D', '#6A2CF5', '#22D3EE', '#6A2CF5', '#1A0B3D'], double: true, crown: true, spin: true, orbit: true, deco: { icon: 'star', count: 6, color: '#FDE68A' }, glow: '#6A2CF5' },
  20: { name: 'Legendary', ring: ['#FF3D00', '#FFD600', '#00E5FF', '#D500F9', '#FF3D00'], double: true, crown: true, spin: true, orbit: true, laurel: true, deco: { icon: 'diamond', count: 8, color: '#FFFFFF' }, glow: '#FFD600' },
};

// Special frames earned from achievements (picked instead of the level frame).
const SPECIAL_FRAMES = {
  sunburst: { name: 'Sunburst', ring: ['#E0362B', '#F07A2A', '#F8B62D'], deco: { icon: 'sunny', count: 3, color: '#F8B62D' } },
  starlight: { name: 'Starlight', ring: ['#F5A90A', '#FFE08A', '#F5A90A'], deco: { icon: 'star', count: 5, color: '#F5A90A' }, glow: '#F5A90A' },
  flame: { name: 'Rally Flame', ring: ['#B71C1C', '#FF5722', '#FFC107'], double: true, deco: { icon: 'flame', count: 3, color: '#FF7043' }, glow: '#FF5722' },
  century: { name: 'Century', ring: ['#0B3D91', '#F2C14E', '#0B3D91'], double: true, crown: true, deco: { icon: 'ribbon', count: 2, color: '#F2C14E' }, glow: '#F2C14E' },
  legend: { name: 'Legend', ring: ['#FF3D00', '#FFD600', '#00E5FF', '#D500F9', '#FF3D00'], double: true, crown: true, spin: true, laurel: true, deco: { icon: 'trophy', count: 2, color: '#FFD600' }, glow: '#FFD600' },
};

// Achievements. Each gives a tag (shown under your name) and some give a frame.
// stats: { hours, entries, places, kinds, sheets, confirms, ratingAvg, ratingCount, bestRating }
const ACHIEVEMENTS = [
  { id: 'first-hour', name: 'First Steps', desc: 'Log your first volunteer hour.', icon: 'footsteps', tag: 'Rookie Rallier', test: (s) => s.hours >= 1 },
  { id: 'ten-hours', name: 'Helping Hand', desc: 'Reach 10 hours.', icon: 'hand-left', tag: 'Helping Hand', test: (s) => s.hours >= 10 },
  { id: 'twenty-five', name: 'Community Champ', desc: 'Reach 25 hours.', icon: 'sunny', tag: 'Community Champ', frame: 'sunburst', test: (s) => s.hours >= 25 },
  { id: 'super-rally', name: 'Super Rally', desc: 'Reach 50 hours.', icon: 'flame', tag: 'Super Rally', frame: 'flame', test: (s) => s.hours >= 50 },
  { id: 'century', name: 'Century Club', desc: 'Reach 100 hours.', icon: 'ribbon', tag: 'Century Club', frame: 'century', test: (s) => s.hours >= 100 },
  { id: 'hero', name: 'Hometown Hero', desc: 'Reach 250 hours.', icon: 'shield-checkmark', tag: 'Hometown Hero', test: (s) => s.hours >= 250 },
  { id: 'legend', name: 'Rally Legend', desc: 'Reach 500 hours.', icon: 'trophy', tag: 'Rally Legend', frame: 'legend', test: (s) => s.hours >= 500 },
  { id: 'explorer', name: 'Explorer', desc: 'Volunteer at 3 different places.', icon: 'compass', tag: 'Explorer', test: (s) => s.places >= 3 },
  { id: 'variety', name: 'Variety Pack', desc: 'Try 3 different kinds of volunteering.', icon: 'apps', tag: 'Variety Pack', test: (s) => s.kinds >= 3 },
  { id: 'paper-trail', name: 'Paper Trail', desc: 'Scan 5 signed hours sheets.', icon: 'document-text', tag: 'Paper Trail', test: (s) => s.sheets >= 5 },
  { id: 'five-star', name: 'Five-Star Volunteer', desc: 'Get a 5-star rating from a sponsor.', icon: 'star', tag: 'Five-Star Volunteer', frame: 'starlight', test: (s) => s.bestRating >= 5 },
  { id: 'trusted', name: 'Trusted Helper', desc: 'Get 3 sponsor confirmations.', icon: 'checkmark-done', tag: 'Trusted Helper', test: (s) => s.confirms >= 3 },
];

function unlockedAchievements(stats) {
  return ACHIEVEMENTS.filter((a) => a.test(stats)).map((a) => a.id);
}

module.exports = { LEVEL_HOURS, MAX_LEVEL, levelFor, levelInfo, LEVEL_FRAMES, SPECIAL_FRAMES, ACHIEVEMENTS, unlockedAchievements };
