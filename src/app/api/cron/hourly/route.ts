import { ApiError, route } from '@/lib/api';
import { expireStreaks } from '@/lib/check-ins';
import { sendReminders } from '@/lib/reminders';
import { prisma } from '@/lib/prisma';
import { secretsMatch } from '../../../../../socket-auth.mjs';

export const maxDuration = 60;

/** Housekeeping. Safe to run as often as you like; see docs/self-hosting.md for how to schedule it. */
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new ApiError(503, 'Set CRON_SECRET to turn on scheduled jobs.');
  if (!secretsMatch(req.headers.get('authorization') ?? '', `Bearer ${secret}`)) throw new ApiError(401, 'Unauthorized');
  const [streaksEnded, reminders] = await Promise.all([
    expireStreaks(),
    sendReminders(),
    prisma.$executeRaw`DELETE FROM rate_limits WHERE expires_at < now()`,
  ]);
  return { streaksEnded, reminders };
});
