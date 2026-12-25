export type GoalType = 'QUIT_HABIT' | 'BUILD_HABIT';

export interface GoalCategory {
  id: string;
  label: string;
  hint: string;
}

/** Ids are stored on members and pods, so never rename one. Labels can change freely. */
export const QUIT_GOALS: GoalCategory[] = [
  { id: 'quit_social_media', label: 'Social media', hint: 'Endless scrolling' },
  { id: 'quit_late_night_phone', label: 'Late-night phone use', hint: 'Screens in bed' },
  { id: 'quit_binge_watching', label: 'Binge watching', hint: 'One more episode' },
  { id: 'quit_gaming', label: 'Too much gaming', hint: 'Play less, on purpose' },
  { id: 'quit_procrastination', label: 'Procrastination', hint: 'Putting off what matters' },
  { id: 'quit_avoiding_responsibilities', label: 'Avoiding responsibilities', hint: 'Facing the list' },
  { id: 'quit_smoking', label: 'Smoking or vaping', hint: 'Nicotine in any form' },
  { id: 'quit_alcohol', label: 'Alcohol', hint: 'Cutting down or stopping' },
  { id: 'quit_drugs', label: 'Other substances', hint: 'Cutting down or stopping' },
  { id: 'quit_gambling', label: 'Gambling', hint: 'Betting, slots, trading for thrills' },
  { id: 'quit_pornography', label: 'Pornography', hint: 'Cutting down or stopping' },
  { id: 'quit_overspending', label: 'Impulse spending', hint: 'Shopping you regret' },
  { id: 'quit_junk_food', label: 'Junk food', hint: 'Snacking on autopilot' },
  { id: 'quit_energy_drinks', label: 'Caffeine and energy drinks', hint: 'Running on cans' },
  { id: 'quit_oversleeping', label: 'Snoozing the alarm', hint: 'Getting up when planned' },
  { id: 'quit_nail_biting', label: 'Nail biting or skin picking', hint: 'Hands need a new job' },
  { id: 'quit_negative_self_talk', label: 'Harsh self-talk', hint: 'A kinder inner voice' },
  { id: 'quit_jealousy', label: 'Comparing myself to others', hint: 'Your own pace' },
  { id: 'quit_anger', label: 'Losing my temper', hint: 'Pausing before reacting' },
  { id: 'quit_gossip', label: 'Gossip', hint: 'Speaking kindly' },
  { id: 'quit_lying', label: 'Small lies', hint: 'Being straight with people' },
];

export const BUILD_GOALS: GoalCategory[] = [
  { id: 'build_exercise', label: 'Exercise', hint: 'Moving most days' },
  { id: 'build_stretching', label: 'Stretching or yoga', hint: 'A few minutes daily' },
  { id: 'build_sleep_schedule', label: 'Regular sleep', hint: 'Same bedtime, same alarm' },
  { id: 'build_early_wake', label: 'Waking up earlier', hint: 'Mornings that start calm' },
  { id: 'build_healthy_eating', label: 'Eating well', hint: 'Cooking more, planning meals' },
  { id: 'build_water', label: 'Drinking more water', hint: 'A glass at a time' },
  { id: 'build_meditation', label: 'Meditation', hint: 'Sitting quietly' },
  { id: 'build_journaling', label: 'Journaling', hint: 'A page a day' },
  { id: 'build_prayer', label: 'Prayer or spiritual practice', hint: 'Daily time set aside' },
  { id: 'build_reading', label: 'Reading', hint: 'Books over feeds' },
  { id: 'build_studying', label: 'Studying', hint: 'Showing up to the desk' },
  { id: 'build_learning', label: 'Learning a skill', hint: 'Language, code, instrument' },
  { id: 'build_creative', label: 'Creative work', hint: 'Writing, art, music' },
  { id: 'build_planning', label: 'Planning my day', hint: 'Three things that matter' },
  { id: 'build_saving', label: 'Saving money', hint: 'A little, regularly' },
  { id: 'build_digital_detox', label: 'Time without screens', hint: 'An hour offline' },
  { id: 'build_family_calls', label: 'Calling family', hint: 'Staying in touch' },
  { id: 'build_relationships', label: 'Seeing friends', hint: 'Making the plan' },
  { id: 'build_helping', label: 'Helping someone', hint: 'One kind act' },
  { id: 'build_compliments', label: 'Giving compliments', hint: 'Saying it out loud' },
  { id: 'build_cold_showers', label: 'Cold showers', hint: 'Brave mornings' },
];

const ALL = new Map([...QUIT_GOALS, ...BUILD_GOALS].map((g) => [g.id, g]));

/** Goals that tend to need the same kind of support. */
const FAMILIES: string[][] = [
  ['quit_social_media', 'quit_late_night_phone', 'quit_binge_watching', 'quit_gaming', 'build_digital_detox'],
  ['quit_procrastination', 'quit_avoiding_responsibilities', 'build_planning', 'build_studying'],
  ['quit_smoking', 'quit_alcohol', 'quit_drugs'],
  ['quit_gambling', 'quit_overspending', 'build_saving'],
  ['quit_junk_food', 'quit_energy_drinks', 'build_healthy_eating', 'build_water'],
  ['quit_negative_self_talk', 'quit_jealousy', 'quit_anger', 'build_meditation', 'build_journaling'],
  ['quit_oversleeping', 'quit_late_night_phone', 'build_sleep_schedule', 'build_early_wake'],
  ['build_exercise', 'build_stretching', 'build_cold_showers'],
  ['build_reading', 'build_studying', 'build_learning', 'build_creative'],
  ['build_prayer', 'build_meditation', 'build_journaling'],
  ['build_family_calls', 'build_relationships', 'build_helping', 'build_compliments', 'quit_gossip', 'quit_lying'],
];

export const goalsFor = (type: GoalType) => (type === 'QUIT_HABIT' ? QUIT_GOALS : BUILD_GOALS);

export const isGoal = (type: GoalType, id: string) => goalsFor(type).some((g) => g.id === id);

export const goalLabel = (id: string | null | undefined) => (id ? ALL.get(id)?.label ?? null : null);

export const areRelatedGoals = (a: string, b: string) =>
  FAMILIES.some((family) => family.includes(a) && family.includes(b));
