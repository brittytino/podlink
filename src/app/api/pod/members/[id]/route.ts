import { ApiError, route } from '@/lib/api';
import { randomInviteCode } from '@/lib/names';
import { exitPod } from '@/lib/pods';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod, syncMember } from '@/lib/realtime';
import { requirePodMember } from '@/lib/session';

/** Lets whoever runs a private pod remove someone. The code changes too, so they can't walk back in. */
export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requirePodMember();
  await limit('sensitive', user.id);
  if (id === user.id) throw new ApiError(400, 'To go yourself, choose “Leave pod”.');
  await prisma.$transaction(async (tx) => {
    const pod = await tx.pod.findFirst({ where: { id: user.podId, ownerId: user.id, isPrivate: true } });
    if (!pod) throw new ApiError(403, 'Only the person who runs the pod can remove someone.');
    const member = await tx.user.findFirst({ where: { id, podId: user.podId, isAI: false } });
    if (!member) throw new ApiError(404, 'They are no longer in this pod.');
    await exitPod(tx, id, user.podId);
    await tx.pod.update({ where: { id: user.podId }, data: { inviteCode: randomInviteCode() } });
  });
  await syncMember(id, null);
  await emitToPod(user.podId, 'pod:changed', {});
});
