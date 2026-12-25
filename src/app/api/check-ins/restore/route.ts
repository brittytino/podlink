import { z } from 'zod';
import { readBody, route } from '@/lib/api';
import { restoreDay } from '@/lib/check-ins';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { requireUser } from '@/lib/session';
import { day } from '@/lib/validation';

export const POST = route(async (req) => {
  const user = await requireUser();
  await limit('write', user.id);
  const body = await readBody(req, z.object({ day }));
  const result = await restoreDay(user, body.day);
  if (user.podId) await emitToPod(user.podId, 'check-in', { userId: user.id, podComplete: false });
  return result;
});
