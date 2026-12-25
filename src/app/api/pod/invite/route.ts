import { ApiError, route } from '@/lib/api';
import { randomInviteCode } from '@/lib/names';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { requirePodMember } from '@/lib/session';

/** A new code. The old one stops working straight away. */
export const POST = route(async () => {
  const user = await requirePodMember();
  await limit('sensitive', user.id);
  const inviteCode = randomInviteCode();
  const { count } = await prisma.pod.updateMany({
    where: { id: user.podId, ownerId: user.id, isPrivate: true },
    data: { inviteCode },
  });
  if (count === 0) throw new ApiError(403, 'Only the person who runs the pod can change the invite code.');
  await emitToPod(user.podId, 'pod:changed', {});
  return { inviteCode };
});
