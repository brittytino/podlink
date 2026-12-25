import { blockedIds } from './chat';
import { prisma } from './prisma';

/** The two numbers behind the badges in the navigation. */
export async function notificationsFor(user: { id: string; podId: string | null; podLastReadAt: Date | null }) {
  if (!user.podId) return { unread: 0, alerts: 0 };
  const hidden = [user.id, ...(await blockedIds(user.id))];
  const [unread, alerts] = await Promise.all([
    prisma.podMessage.count({
      where: {
        podId: user.podId,
        userId: { notIn: hidden },
        isDeleted: false,
        ...(user.podLastReadAt && { createdAt: { gt: user.podLastReadAt } }),
      },
    }),
    prisma.crisisAlert.count({ where: { podId: user.podId, status: 'ACTIVE', userId: { notIn: hidden } } }),
  ]);
  return { unread, alerts };
}
