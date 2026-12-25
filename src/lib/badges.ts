export const BADGES = [
  { type: 'FIRST_CHECK_IN', emoji: '🌱', name: 'First step', how: 'Check in for the first time' },
  { type: 'SEVEN_DAY_STREAK', emoji: '🔥', name: 'One week', how: '7 days on track in a row' },
  { type: 'THIRTY_DAY_STREAK', emoji: '🌙', name: 'One month', how: '30 days on track in a row' },
  { type: 'HUNDRED_DAY_STREAK', emoji: '💯', name: 'One hundred', how: '100 days on track in a row' },
  { type: 'COMEBACK', emoji: '🪃', name: 'Comeback', how: 'Three days on track again after a slip' },
  { type: 'INSTANT_RESPONDER', emoji: '🤝', name: 'There in a flash', how: 'Answer a podmate within 10 minutes' },
  { type: 'POD_CHAMPION', emoji: '⭕', name: 'Full circle', how: 'Everyone in your pod on track the same day' },
];

export const MOODS = [
  { value: 1, emoji: '😞', label: 'Rough' },
  { value: 2, emoji: '😕', label: 'Low' },
  { value: 3, emoji: '😐', label: 'Okay' },
  { value: 4, emoji: '🙂', label: 'Good' },
  { value: 5, emoji: '😄', label: 'Great' },
];

export const badgeFor = (type: string) => BADGES.find((b) => b.type === type);
