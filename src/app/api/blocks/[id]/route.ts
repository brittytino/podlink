import { ApiError, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';

/** Hides someone's messages from the member and keeps the two from being matched again. */
export const PUT = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  await limit('write', user.id);
  // Only people the member can see, so this can't be used to test whether an id exists
  const other = await prisma.user.findFirst({ where: { id, podId: user.podId ?? '', isAI: false } });
  if (!other || id === user.id) throw new ApiError(404, 'They are no longer in your pod.');
  await prisma.userBlock.createMany({ data: [{ blockerId: user.id, blockedId: id }], skipDuplicates: true });
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  await prisma.userBlock.deleteMany({ where: { blockerId: user.id, blockedId: id } });
});
