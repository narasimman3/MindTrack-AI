export const MOODS = [
  {
    id: 'happy',
    label: 'Happy',
    emoji: '😊',
    icon: { android: 'sentiment_very_satisfied', web: 'sentiment_very_satisfied', ios: 'face.smiling.inverse' },
    color: '#EAAA00', // Marigold
    bg: 'rgba(234, 170, 0, 0.16)',
    darkBg: 'rgba(234, 170, 0, 0.24)',
    score: 5,
    shortTip: 'Savor what brought you joy today.',
  },
  {
    id: 'calm',
    label: 'Calm',
    emoji: '😌',
    icon: { android: 'spa', web: 'spa', ios: 'leaf.fill' },
    color: '#2E7D5B',
    bg: 'rgba(46, 125, 91, 0.13)',
    darkBg: 'rgba(122, 208, 168, 0.20)',
    score: 4,
    shortTip: 'A steady, peaceful mind helps clear reflection.',
  },
  {
    id: 'neutral',
    label: 'Neutral',
    emoji: '😐',
    icon: { android: 'sentiment_neutral', web: 'sentiment_neutral', ios: 'circle.dashed' },
    color: '#737780', // Muted Grey
    bg: 'rgba(115, 119, 128, 0.14)',
    darkBg: 'rgba(221, 227, 232, 0.16)',
    score: 3,
    shortTip: 'Ordinary days often hold quiet insights.',
  },
  {
    id: 'sad',
    label: 'Sad',
    emoji: '😔',
    icon: { android: 'sentiment_dissatisfied', web: 'sentiment_dissatisfied', ios: 'cloud.rain.fill' },
    color: '#5C4D7D',
    bg: 'rgba(92, 77, 125, 0.14)',
    darkBg: 'rgba(167, 152, 204, 0.22)',
    score: 2,
    shortTip: 'Be gentle with yourself — writing can lighten the load.',
  },
  {
    id: 'anxious',
    label: 'Anxious',
    emoji: '😟',
    icon: { android: 'sentiment_stressed', web: 'sentiment_stressed', ios: 'wind' },
    color: '#7A2352',
    bg: 'rgba(122, 35, 82, 0.13)',
    darkBg: 'rgba(218, 130, 174, 0.22)',
    score: 1,
    shortTip: 'Slow down and put what is on your mind onto paper.',
  },
  {
    id: 'excited',
    label: 'Excited',
    emoji: '🤩',
    icon: { android: 'auto_awesome', web: 'auto_awesome', ios: 'sparkles' },
    color: '#C97B00',
    bg: 'rgba(201, 123, 0, 0.14)',
    darkBg: 'rgba(234, 170, 0, 0.22)',
    score: 5,
    shortTip: 'Channel your momentum into something meaningful.',
  },
];

export const MOOD_MAP = MOODS.reduce((acc, mood) => {
  acc[mood.id] = mood;
  return acc;
}, {});

export function getMoodById(id) {
  const key = typeof id === 'string' ? id.trim().toLowerCase() : 'neutral';
  return MOOD_MAP[key] || MOOD_MAP.neutral;
}

export const JOURNAL_PROMPTS = [
  'What is one small win from today?',
  'What made me feel most like myself today?',
  'Something I want to let go of tonight...',
  'A moment I am quietly grateful for...',
];
