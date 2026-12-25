import { z } from 'zod';
import { readBody, route } from '@/lib/api';
import { checkIn, progressFor } from '@/lib/check-ins';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { requireUser } from '@/lib/session';

export const GET = route(async (req) => {
  const user = await requireUser();
  const days = z.coerce.number().int().min(1).max(400).catch(180).parse(req.nextUrl.searchParams.get('days'));
  return progressFor(user, days);
});

const Body = z.object({
  onTrack: z.boolean('Choose how today went.'),
  mood: z.number().int().min(1).max(5).nullish(),
  note: z.string().max(1000, 'Notes can be up to 1000 characters.').nullish(),
});

export const POST = route(async (req) => {
  const user = await requireUser();
  await limit('write', user.id);
  const result = await checkIn(user, await readBody(req, Body));
  if (user.podId) await emitToPod(user.podId, 'check-in', { userId: user.id, podComplete: result.podComplete });
  return result;
});
