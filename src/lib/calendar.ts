/**
 * Calendar days, kept as plain `YYYY-MM-DD` strings in the member's own time zone.
 *
 * A check-in belongs to a day, not to an instant. Working with day strings (and storing them as
 * midnight UTC of that day) means a streak never depends on where the server is or on daylight saving.
 */
export type Day = string;

const DAY_MS = 86_400_000;

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string) {
  const zone = isTimeZone(timeZone) ? timeZone : 'UTC';
  let found = formatters.get(zone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(zone, found);
  }
  return found;
}

function localParts(at: Date, timeZone: string) {
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(at).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

/** The calendar day it is at `at` in `timeZone`. */
export const localDay = (at: Date, timeZone: string): Day => localParts(at, timeZone).day;

/** The hour (0 to 23) it is at `at` in `timeZone`. */
export const localHour = (at: Date, timeZone: string): number => localParts(at, timeZone).hour;

/** How a day is stored in the database. */
export const dayToDate = (day: Day): Date => new Date(`${day}T00:00:00.000Z`);

export const dateToDay = (date: Date): Day => date.toISOString().slice(0, 10);

export const addDays = (day: Day, amount: number): Day =>
  dateToDay(new Date(dayToDate(day).getTime() + amount * DAY_MS));

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export const daysBetween = (from: Day, to: Day): number =>
  Math.round((dayToDate(to).getTime() - dayToDate(from).getTime()) / DAY_MS);

/** The `count` days ending on `last`, oldest first. */
export const lastDays = (last: Day, count: number): Day[] =>
  Array.from({ length: count }, (_, i) => addDays(last, i - count + 1));
