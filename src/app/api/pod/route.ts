import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { podFor } from '@/lib/pod-view';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { requirePodMember } from '@/lib/session';
import { podName } from '@/lib/validation';

export const GET = route(async () => {
  const user = await requirePodMember();
  return podFor(user);
});

export const PATCH = route(async (req) => {
  const user = await requirePodMember();
  await limit('write', user.id);
  const { name } = await readBody(req, z.object({ name: podName }));
  const { count } = await prisma.pod.updateMany({ where: { id: user.podId, ownerId: user.id }, data: { name } });
  if (count === 0) throw new ApiError(403, 'Only the person who runs the pod can rename it.');
  await emitToPod(user.podId, 'pod:changed', {});
});
