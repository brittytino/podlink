import { ApiError, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { emitToPod } from '@/lib/realtime';
import { requirePodMember } from '@/lib/session';

/** Only the person who asked can say they are okay. */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  const user = await requirePodMember();
  const { count } = await prisma.crisisAlert.updateMany({
    where: { id, podId: user.podId, userId: user.id, status: 'ACTIVE' },
    data: { status: 'RESOLVED', resolvedAt: new Date() },
  });
  if (count === 0) throw new ApiError(404, 'That request is already closed.');
  await emitToPod(user.podId, 'alert:resolved', { id });
});
