import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUILD_GOALS, goalLabel, isGoal, QUIT_GOALS } from '@/lib/goals';
import { normalizeInviteCode, randomDisplayName, randomInviteCode } from '@/lib/names';
import { isPushEndpoint } from '@/lib/push';
import { clientIp } from '@/lib/rate-limit';
import { safeAvatar } from '@/lib/serializers';
import { isPodImage } from '@/lib/uploads';
import { password } from '@/lib/validation';

afterEach(() => vi.unstubAllEnvs());

const POD = '6f1c2b1e-3a54-4f0a-9f7e-0a1b2c3d4e5f';
const FILE = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

describe('goals', () => {
  it('has unique ids with the right prefix', () => {
    const ids = [...QUIT_GOALS, ...BUILD_GOALS].map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(QUIT_GOALS.every((g) => g.id.startsWith('quit_'))).toBe(true);
    expect(isGoal('BUILD_HABIT', 'quit_smoking')).toBe(false);
    expect(goalLabel('nope')).toBeNull();
  });
});

describe('names', () => {
  it('makes codes that can be typed back in any style', () => {
    const code = randomInviteCode();
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(normalizeInviteCode(` ${code.slice(0, 4).toLowerCase()}-${code.slice(4)} `)).toBe(code);
    expect(randomDisplayName()).toMatch(/^\w+ \w+$/);
  });
});

describe('clientIp', () => {
  it('ignores addresses the caller made up', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.9' }))).toBe('203.0.113.9');
    vi.stubEnv('TRUSTED_PROXIES', '2');
    expect(clientIp(new Headers({ 'x-forwarded-for': '6.6.6.6, 203.0.113.9, 10.0.0.1' }))).toBe('203.0.113.9');
  });
});

describe('addresses sent by browsers', () => {
  it('only accepts pictures from the same pod', () => {
    expect(isPodImage(`/api/uploads/pods/${POD}/${FILE}.webp`, POD)).toBe(true);
    expect(isPodImage(`/api/uploads/pods/${FILE}/${FILE}.webp`, POD)).toBe(false);
    expect(isPodImage(`/api/uploads/pods/${POD}/../../../.env`, POD)).toBe(false);
    expect(isPodImage('https://tracker.example/pixel.gif', POD)).toBe(false);
  });
  it('only pushes to real push services', () => {
    expect(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc')).toBe(true);
    expect(isPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true);
    expect(isPushEndpoint('https://web.push.apple.com/abc')).toBe(true);
    expect(isPushEndpoint('https://fcm.googleapis.com.evil.test/')).toBe(false);
    expect(isPushEndpoint('http://169.254.169.254/latest/meta-data')).toBe(false);
  });
  it('never shows a photo copied from Google', () => {
    expect(safeAvatar('https://lh3.googleusercontent.com/a/photo')).toBeNull();
    expect(safeAvatar(`/api/uploads/avatars/${FILE}.webp`)).toContain(FILE);
  });
});

describe('password', () => {
  it('asks for length, not symbols', () => {
    expect(password.safeParse('short').success).toBe(false);
    expect(password.safeParse('four plain words here').success).toBe(true);
    expect(password.safeParse('é'.repeat(40)).success).toBe(false);
  });
});
