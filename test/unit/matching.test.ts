import { describe, expect, it } from 'vitest';
import { hoursInUtc, parseAvailability, rankPods, sharedHours, type CandidatePod, type Seeker } from '@/lib/matching';

const at = new Date('2026-01-15T12:00:00Z');
const day = { start: '08:00', end: '22:00' };
const seeker: Seeker = { goalType: 'QUIT_HABIT', goalCategory: 'quit_smoking', timezone: 'Europe/London', availability: day };
const pod = (id: string, over: Partial<CandidatePod> = {}): CandidatePod => ({
  id,
  goalType: 'QUIT_HABIT',
  goalCategory: 'quit_smoking',
  members: [{ timezone: 'Europe/London', availability: day }],
  ...over,
});

describe('availability', () => {
  it('is compared in the same clock, not as written', () => {
    const london = hoursInUtc('Europe/London', { start: '09:00', end: '17:00' }, at);
    const delhi = hoursInUtc('Asia/Kolkata', { start: '09:00', end: '17:00' }, at);
    expect(london.size).toBe(8);
    expect([...london].filter((h) => delhi.has(h)).length).toBeLessThan(5);
  });
  it('handles nights', () => {
    expect([...hoursInUtc('UTC', { start: '22:00', end: '02:00' }, at)].sort((a, b) => a - b)).toEqual([0, 1, 22, 23]);
  });
  it('falls back when what is saved makes no sense', () => {
    expect(parseAvailability({ start: '25:00' })).toEqual({ start: '08:00', end: '22:00' });
    expect(parseAvailability(null)).toEqual({ start: '08:00', end: '22:00' });
  });
  it('counts shared hours', () => {
    expect(sharedHours(seeker, pod('a').members, at)).toBe(14);
    expect(sharedHours(seeker, [], at)).toBe(0);
  });
});

describe('rankPods', () => {
  it('puts the same goal before a related one before any other', () => {
    const ranked = rankPods(seeker, [pod('other', { goalCategory: 'quit_gossip' }), pod('related', { goalCategory: 'quit_alcohol' }), pod('same')], at);
    expect(ranked.map((p) => p.id)).toEqual(['same', 'related', 'other']);
  });
  it('prefers people who are awake at the same time', () => {
    const far = pod('a-far', { members: [{ timezone: 'Pacific/Auckland', availability: { start: '09:00', end: '18:00' } }] });
    expect(rankPods(seeker, [far, pod('b-near')], at)[0].id).toBe('b-near');
  });
  it('never mixes unrelated quitting and building pods', () => {
    expect(rankPods(seeker, [pod('x', { goalType: 'BUILD_HABIT', goalCategory: 'build_reading' })], at)).toEqual([]);
  });
});
