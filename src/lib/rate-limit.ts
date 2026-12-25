import { createHash } from 'node:crypto';
import { ApiError } from './api';
import { prisma } from './prisma';

const MINUTE = 60;
const HOUR = 60 * MINUTE;

/** name: [requests, seconds] */
const LIMITS = {
  'login:account-ip': [10, 15 * MINUTE],
  'login:account': [60, HOUR],
  'login:ip': [60, 15 * MINUTE],
  register: [10, HOUR],
  'email:ip': [15, HOUR],
  'email:address': [4, HOUR],
  token: [30, HOUR],
  message: [30, MINUTE],
  upload: [20, 10 * MINUTE],
  alert: [6, HOUR],
  report: [20, HOUR],
  reaction: [60, MINUTE],
  invite: [15, 15 * MINUTE],
  match: [8, HOUR],
  sensitive: [10, HOUR],
  write: [60, MINUTE],
} satisfies Record<string, [number, number]>;

export type LimitName = keyof typeof LIMITS;

/**
 * The caller's address. Each proxy appends the address it saw, so with one proxy in front the last
 * entry is the only one the caller can't make up. Set TRUSTED_PROXIES if there are more.
 */
export function clientIp(headers: Headers): string {
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXIES) || 1);
  const chain = (headers.get('x-forwarded-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return chain.at(-Math.min(hops, chain.length)) ?? headers.get('x-real-ip') ?? 'unknown';
}

/** Counts one use and says whether it is still within the limit. One atomic statement, no races. */
export async function withinLimit(name: LimitName, who: string): Promise<boolean> {
  if (process.env.DISABLE_RATE_LIMITS === 'true' && process.env.NODE_ENV !== 'production') return true;
  const [max, seconds] = LIMITS[name];
  // Hashed so the table never holds addresses or emails
  const key = `${name}:${createHash('sha256').update(who).digest('base64url').slice(0, 32)}`;
  const rows = await prisma.$queryRaw<{ hits: number }[]>`
    INSERT INTO rate_limits (key, hits, expires_at)
    VALUES (${key}, 1, now() + make_interval(secs => ${seconds}))
    ON CONFLICT (key) DO UPDATE SET
      hits = CASE WHEN rate_limits.expires_at <= now() THEN 1 ELSE rate_limits.hits + 1 END,
      expires_at = CASE WHEN rate_limits.expires_at <= now() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END
    RETURNING hits`;
  return rows[0].hits <= max;
}

export async function limit(name: LimitName, who: string): Promise<void> {
  if (!(await withinLimit(name, who))) {
    throw new ApiError(429, 'That is a lot of requests. Wait a few minutes and try again.', 'rate_limited');
  }
}
