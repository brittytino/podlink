import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { pushEnabled } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import { isPushEndpoint, sendPush } from '@/lib/push';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';

const Subscription = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint, 'This browser’s push service isn’t supported.'),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export const POST = route(async (req) => {
  const user = await requireUser();
  if (!pushEnabled()) throw new ApiError(409, 'Notifications are not set up on this server.');
  await limit('sensitive', user.id);
  const { endpoint, keys } = await readBody(req, Subscription);
  const data = { userId: user.id, p256dh: keys.p256dh, auth: keys.auth };
  await prisma.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data });
  const reached = await sendPush([user.id], {
    title: 'Notifications are on',
    body: 'You will hear from us when your pod needs you.',
    path: '/settings',
    tag: 'welcome',
  });
  return { delivered: reached.has(user.id) };
});

export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { endpoint } = await readBody(req, z.object({ endpoint: z.string().max(1000) }));
  await prisma.pushSubscription.deleteMany({ where: { userId: user.id, endpoint } });
});
