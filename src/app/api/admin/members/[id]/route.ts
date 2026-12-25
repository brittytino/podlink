import { ApiError, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/session';

/** Lifts a suspension. */
export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  await requireAdmin();
  const { count } = await prisma.user.updateMany({
    where: { id, suspendedAt: { not: null } },
    data: { suspendedAt: null },
  });
  if (count === 0) throw new ApiError(404, 'That account isn’t suspended.');
});
