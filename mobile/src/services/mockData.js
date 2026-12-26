import { getOffsetDateKey } from '@/utils/dateUtils';

export const INITIAL_USER = {
  name: 'Aanya Verma',
  email: 'aanya.verma@mindtrack.demo',
  bio: 'Building calmer mornings, one honest page at a time.',
  joinedLabel: 'Member since October 2026',
};

export const INITIAL_ENTRIES = [
  {
    id: 'entry-1',
    title: 'Quiet Sunday reset & warm coffee',
    content:
      'Started the morning without checking my phone for the first hour. Made filter coffee, opened the window to the cool breeze, and wrote down three simple priorities for the week ahead. Feeling grounded and clear about what actually matters right now.',
    mood: 'calm',
    dateKey: getOffsetDateKey(0),
    timeLabel: '08:15 AM',
    aiSampleNote:
      'Morning phone-free routines appear closely linked to your calmest days. Consider protecting this first hour twice more this week.',
  },
  {
    id: 'entry-2',
    title: 'Small breakthrough on the presentation',
    content:
      'I was worried all afternoon that my slide deck felt too cluttered. After stepping away for a twenty-minute walk, the entire story clicked into place. Reworked the flow, cut half the text, and shared it with the team — got genuinely encouraging feedback!',
    mood: 'happy',
    dateKey: getOffsetDateKey(-1),
    timeLabel: '06:40 PM',
    aiSampleNote:
      'Short breaks helped shift you from uncertainty to creative clarity. Stepping away seems to unlock your best thinking.',
  },
  {
    id: 'entry-3',
    title: 'Too many tabs open in my mind',
    content:
      'Had a packed schedule today with back-to-back calls and delayed deadlines. Felt a tight knot in my chest around 3 PM. I wrote a brain dump on scrap paper and picked just one task to finish before closing my laptop. Still a bit tense, but proud I paused.',
    mood: 'anxious',
    dateKey: getOffsetDateKey(-2),
    timeLabel: '09:10 PM',
    aiSampleNote:
      'High-density meeting days correlate with tension. Narrowing focus to one anchor task helped you regain composure.',
  },
  {
    id: 'entry-4',
    title: 'Weekend pottery workshop booked!',
    content:
      'Finally signed up for the beginner ceramics class I have been eyeing for months. Something about learning a tactile skill away from screens feels genuinely exciting. Already picturing my slightly lopsided mug on my desk.',
    mood: 'excited',
    dateKey: getOffsetDateKey(-3),
    timeLabel: '07:25 PM',
    aiSampleNote:
      'Scheduling offline creative hobbies is giving your week a bright forward anchor and boosting positive anticipation.',
  },
  {
    id: 'entry-5',
    title: 'An ordinary, steady Wednesday',
    content:
      'Nothing dramatic happened today — finished groceries, answered lingering messages, cooked pasta, and watched half a documentary. Reminding myself that steady, uneventful days are still good days.',
    mood: 'neutral',
    dateKey: getOffsetDateKey(-4),
    timeLabel: '08:50 PM',
    aiSampleNote:
      'Recognizing ordinary days without pressure supports emotional balance and reduces all-or-nothing thinking.',
  },
  {
    id: 'entry-6',
    title: 'Missing home after a rainy evening',
    content:
      'The heavy rain made everything feel quieter than usual tonight. Called Mom briefly and ended up feeling a wave of homesickness after hanging up. Letting myself sit with the feeling instead of rushing past it.',
    mood: 'sad',
    dateKey: getOffsetDateKey(-5),
    timeLabel: '10:05 PM',
    aiSampleNote:
      'Acknowledging longing gently is healthy emotional processing. A longer video call this weekend might feel comforting.',
  },
  {
    id: 'entry-7',
    title: 'Evening walk under the amber streetlights',
    content:
      'Left my earbuds at home and just walked around the park loop. Noticed the sound of wind through the trees and came back feeling ten pounds lighter. Adding evening walks to my shortlist of reset habits.',
    mood: 'calm',
    dateKey: getOffsetDateKey(-6),
    timeLabel: '07:45 PM',
    aiSampleNote:
      'Unplugged movement appears to be one of your most reliable ways to decompress after mentally busy afternoons.',
  },
  {
    id: 'entry-8',
    title: 'Dinner with old college friends',
    content:
      'Laughed harder than I have in weeks. It felt effortless picking up right where we left off, swapping stories and planning a mini road trip next month. Grateful for friendships that feel like home.',
    mood: 'happy',
    dateKey: getOffsetDateKey(-9),
    timeLabel: '11:02 PM',
    aiSampleNote:
      'Social connection with close friends consistently appears alongside your highest mood ratings this month.',
  },
  {
    id: 'entry-9',
    title: 'Sketching ideas for the new quarter',
    content:
      'Spent an hour mapping out personal learning goals — reading more fiction, cooking two new recipes, and protecting Sunday evenings for reflection. Energized to start small rather than aiming for perfection.',
    mood: 'excited',
    dateKey: getOffsetDateKey(-12),
    timeLabel: '05:30 PM',
    aiSampleNote:
      'Framing goals around curiosity instead of perfection is keeping your motivation energized and sustainable.',
  },
];

export const SAMPLE_AI_REFLECTIONS = [
  {
    id: 'ref-1',
    title: 'Weekly Emotional Reflection',
    tag: 'Sample AI Reflection',
    summary:
      'This week shows a gentle upward rhythm: moments of mid-week stress eased noticeably whenever you created small pauses — morning coffee without screens, a quick walk, or writing a simple priority list.',
    highlight: 'Your calmest entries averaged 2.4x more mentions of outdoor time or unplugged mornings.',
  },
  {
    id: 'ref-2',
    title: 'Emerging Pattern',
    tag: 'Sample AI Pattern',
    summary:
      'You express strongest emotional clarity when reflecting in the evening after finishing one meaningful task. Short check-ins on hectic days prevented tension from carrying into the next morning.',
    highlight: 'Consistent reflection helps turn fleeting feelings into recognizable signals.',
  },
];

export const SAMPLE_SUGGESTIONS = [
  {
    id: 'sug-1',
    icon: { android: 'wb_sunny', web: 'wb_sunny', ios: 'sun.max.fill' },
    title: 'Protect a 30-min phone-free morning',
    description: 'Try repeating your Sunday morning routine on Tuesday and Thursday for calmer focus.',
    category: 'Habit',
  },
  {
    id: 'sug-2',
    icon: { android: 'self_improvement', web: 'self_improvement', ios: 'figure.mind.and.body' },
    title: 'Add a 2-minute midday reset',
    description: 'Before back-to-back meetings, jot down one priority so mental clutter stays manageable.',
    category: 'Focus',
  },
  {
    id: 'sug-3',
    icon: { android: 'favorite', web: 'favorite', ios: 'heart.fill' },
    title: 'Schedule one uplifting connection',
    description: 'Your happiest entries follow real conversations — send a quick voice note to a close friend.',
    category: 'Connection',
  },
];
