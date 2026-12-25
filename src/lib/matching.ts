import { areRelatedGoals, type GoalType } from './goals';
import { localHour } from './calendar';

export interface Availability {
  start: string; // HH:mm, in the member's own time zone
  end: string;
}

export interface Seeker {
  goalType: GoalType | null;
  goalCategory: string | null;
  timezone: string;
  availability: Availability;
}

export interface CandidatePod {
  id: string;
  goalType: GoalType | null;
  goalCategory: string | null;
  members: { timezone: string; availability: Availability }[];
}

export const DEFAULT_AVAILABILITY: Availability = { start: '08:00', end: '22:00' };

export function parseAvailability(value: unknown): Availability {
  const v = value as Partial<Availability> | null;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  return v && typeof v === 'object' && time.test(v.start ?? '') && time.test(v.end ?? '')
    ? { start: v.start!, end: v.end! }
    : DEFAULT_AVAILABILITY;
}

/** The hours of a UTC day in which someone is around. Handles windows that cross midnight. */
export function hoursInUtc(timezone: string, { start, end }: Availability, at = new Date()): Set<number> {
  const from = Number(start.slice(0, 2));
  const until = Number(end.slice(0, 2)) + (Number(end.slice(3)) > 0 ? 1 : 0);
  const length = (until - from + 24) % 24 || 24;
  const midnight = new Date(at);
  midnight.setUTCHours(0, 0, 0, 0);
  const hours = new Set<number>();
  for (let utc = 0; utc < 24; utc += 1) {
    const local = localHour(new Date(midnight.getTime() + utc * 3_600_000), timezone);
    if ((local - from + 24) % 24 < length) hours.add(utc);
  }
  return hours;
}

/** Hours a day the seeker shares with each member, on average. */
export function sharedHours(seeker: Seeker, members: CandidatePod['members'], at = new Date()): number {
  if (members.length === 0) return 0;
  const mine = hoursInUtc(seeker.timezone, seeker.availability, at);
  const total = members.reduce((sum, m) => {
    const theirs = hoursInUtc(m.timezone, m.availability, at);
    return sum + [...theirs].filter((h) => mine.has(h)).length;
  }, 0);
  return total / members.length;
}

/**
 * How good a fit a pod is. The goal matters most, then being awake at the same time, then filling
 * small pods so nobody is left waiting on their own.
 */
export function scorePod(seeker: Seeker, pod: CandidatePod, at = new Date()): number {
  let score = 0;
  if (seeker.goalCategory && pod.goalCategory) {
    if (seeker.goalCategory === pod.goalCategory) score += 60;
    else if (areRelatedGoals(seeker.goalCategory, pod.goalCategory)) score += 35;
  }
  if (seeker.goalType && seeker.goalType === pod.goalType) score += 10;
  score += (Math.min(sharedHours(seeker, pod.members, at), 10) / 10) * 25;
  if (pod.members.length < 3) score += 5;
  return score;
}

export function rankPods(seeker: Seeker, pods: CandidatePod[], at = new Date()): CandidatePod[] {
  return pods
    .filter((pod) => {
      const related =
        seeker.goalCategory !== null &&
        pod.goalCategory !== null &&
        (seeker.goalCategory === pod.goalCategory || areRelatedGoals(seeker.goalCategory, pod.goalCategory));
      return pod.goalType === seeker.goalType || related;
    })
    .map((pod) => ({ pod, score: scorePod(seeker, pod, at) }))
    .sort((a, b) => b.score - a.score || a.pod.id.localeCompare(b.pod.id))
    .map(({ pod }) => pod);
}
