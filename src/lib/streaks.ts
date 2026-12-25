import { addDays, daysBetween, lastDays, type Day } from './calendar';

/** One check-in: the day, and whether the member stayed on track. */
export interface DayRecord {
  day: Day;
  onTrack: boolean;
}

export const RESTORES_PER_MONTH = 3;
export const RESTORE_WINDOW_DAYS = 7;

/**
 * Days in a row on track, ending today or yesterday. Not having checked in yet today does not break a
 * streak; saying "I slipped" does.
 */
export function currentStreak(records: DayRecord[], today: Day): number {
  const byDay = new Map(records.map((r) => [r.day, r.onTrack]));
  if (byDay.get(today) === false) return 0;
  let cursor = byDay.get(today) ? today : addDays(today, -1);
  let length = 0;
  while (byDay.get(cursor)) {
    length += 1;
    cursor = addDays(cursor, -1);
  }
  return length;
}

export function longestStreak(records: DayRecord[]): number {
  const days = records.filter((r) => r.onTrack).map((r) => r.day).sort();
  let longest = 0;
  let run = 0;
  let previous: Day | null = null;
  for (const day of days) {
    if (day === previous) continue;
    run = previous && daysBetween(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return longest;
}

/**
 * The streak saved on a member's row is only true for as long as its last day is recent. This reads it
 * without needing the check-in history or waiting for the hourly job.
 */
export function liveStreak(savedStreak: number, lastSuccessfulDay: Day | null, today: Day): number {
  if (!lastSuccessfulDay) return 0;
  return daysBetween(lastSuccessfulDay, today) <= 1 ? savedStreak : 0;
}

export interface RestoreOption {
  day: Day;
  /** What the current streak would become. */
  streakAfter: number;
}

/**
 * Recent days that a restore could cover: missed or slipped, in the last week, and not from before the
 * member's first check-in. Newest first. Today is never offered, because it can still be checked in.
 */
export function restoreOptions(records: DayRecord[], today: Day): RestoreOption[] {
  if (records.length === 0) return [];
  const byDay = new Map(records.map((r) => [r.day, r.onTrack]));
  const firstDay = records.reduce((min, r) => (r.day < min ? r.day : min), records[0].day);
  return lastDays(addDays(today, -1), RESTORE_WINDOW_DAYS)
    .filter((day) => day >= firstDay && !byDay.get(day))
    .map((day) => ({
      day,
      streakAfter: currentStreak([...records.filter((r) => r.day !== day), { day, onTrack: true }], today),
    }))
    .reverse();
}
