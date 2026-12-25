import { describe, expect, it } from 'vitest';
import { addDays, dateToDay, dayToDate, daysBetween, isTimeZone, lastDays, localDay, localHour } from '@/lib/calendar';
import { currentStreak, liveStreak, longestStreak, restoreOptions, type DayRecord } from '@/lib/streaks';

const days = (...entries: [string, boolean][]): DayRecord[] => entries.map(([day, onTrack]) => ({ day, onTrack }));
const run = (last: string, count: number) => lastDays(last, count).map((day) => ({ day, onTrack: true }));

describe('calendar', () => {
  it('knows it is a different day in different places', () => {
    const at = new Date('2026-03-10T03:30:00Z');
    expect(localDay(at, 'America/Los_Angeles')).toBe('2026-03-09');
    expect(localDay(at, 'UTC')).toBe('2026-03-10');
    expect(localDay(new Date('2026-03-10T12:30:00Z'), 'Pacific/Kiritimati')).toBe('2026-03-11');
    expect(localHour(at, 'Asia/Kolkata')).toBe(9);
    expect(localHour(new Date('2026-03-10T00:10:00Z'), 'UTC')).toBe(0);
  });

  it('stores and reads back the same day, whatever the server time zone', () => {
    expect(dateToDay(dayToDate('2026-02-28'))).toBe('2026-02-28');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });

  it('counts every day once across daylight saving changes', () => {
    const noon = ['2026-03-07', '2026-03-08', '2026-03-09'].map((d) => new Date(`${d}T17:00:00Z`));
    expect(noon.map((at) => localDay(at, 'America/New_York'))).toEqual(['2026-03-07', '2026-03-08', '2026-03-09']);
  });

  it('rejects time zones that do not exist', () => {
    expect(isTimeZone('Europe/Paris')).toBe(true);
    expect(isTimeZone('Mars/Olympus')).toBe(false);
    expect(isTimeZone(undefined)).toBe(false);
  });
});

describe('currentStreak', () => {
  it('counts back from today', () => {
    expect(currentStreak(run('2026-05-10', 4), '2026-05-10')).toBe(4);
  });
  it('is not broken by a day that is not over yet', () => {
    expect(currentStreak(run('2026-05-09', 4), '2026-05-10')).toBe(4);
  });
  it('ends after a whole missed day', () => {
    expect(currentStreak(run('2026-05-08', 4), '2026-05-10')).toBe(0);
  });
  it('ends on a slip, today or earlier', () => {
    expect(currentStreak([...run('2026-05-09', 4), { day: '2026-05-10', onTrack: false }], '2026-05-10')).toBe(0);
    expect(currentStreak(days(['2026-05-08', true], ['2026-05-09', false], ['2026-05-10', true]), '2026-05-10')).toBe(1);
  });
  it('is zero for someone new', () => {
    expect(currentStreak([], '2026-05-10')).toBe(0);
  });
});

describe('longestStreak', () => {
  it('finds the best run, not the latest', () => {
    expect(longestStreak([...run('2026-01-20', 9), ...run('2026-05-10', 2)])).toBe(9);
    expect(longestStreak(days(['2026-01-01', false]))).toBe(0);
  });
});

describe('liveStreak', () => {
  it('stops believing a saved streak once a day has been missed', () => {
    expect(liveStreak(12, '2026-05-09', '2026-05-10')).toBe(12);
    expect(liveStreak(12, '2026-05-08', '2026-05-10')).toBe(0);
    expect(liveStreak(12, null, '2026-05-10')).toBe(0);
  });
});

describe('restoreOptions', () => {
  it('joins the runs on either side of a missed day', () => {
    const records = [...run('2026-05-07', 5), ...run('2026-05-10', 2)];
    expect(restoreOptions(records, '2026-05-10')).toEqual([{ day: '2026-05-08', streakAfter: 8 }]);
  });
  it('offers slips, but not today and nothing before the first check-in', () => {
    const records = days(['2026-05-08', true], ['2026-05-09', false], ['2026-05-10', false]);
    expect(restoreOptions(records, '2026-05-10').map((o) => o.day)).toEqual(['2026-05-09']);
    expect(restoreOptions([], '2026-05-10')).toEqual([]);
  });
  it('only reaches back a week', () => {
    expect(restoreOptions(days(['2026-04-01', true]), '2026-05-10').map((o) => o.day)).toEqual(
      lastDays('2026-05-09', 7).reverse(),
    );
  });
});
