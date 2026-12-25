import { prisma } from './prisma';
import { postMessage } from './chat';

const INSTANT_REPLY_MS = 10 * 60_000;

/**
 * Members can write a few words ahead of time for when they are away. When someone asks for support,
 * one of those notes is posted, taking turns, and always labelled as an automatic reply.
 */
export async function postAwayNote(alert: { id: string; podId: string; userId: string }): Promise<void> {
  const [pod, candidates] = await Promise.all([
    prisma.pod.findUnique({ where: { id: alert.podId }, select: { lastShownMessageUserId: true } }),
    prisma.user.findMany({
      where: {
        podId: alert.podId,
        isAI: false,
        id: { not: alert.userId },
        availabilityMessage: { not: null },
        // Never speak for someone to a person they have blocked, or who has blocked them
        blocksMade: { none: { blockedId: alert.userId } },
        blocksReceived: { none: { blockerId: alert.userId } },
      },
      orderBy: { id: 'asc' },
      select: { id: true, availabilityMessage: true },
    }),
  ]);
  const withNotes = candidates.filter((c) => c.availabilityMessage?.trim());
  if (withNotes.length === 0) return;
  const lastIndex = withNotes.findIndex((c) => c.id === pod?.lastShownMessageUserId);
  const next = withNotes[(lastIndex + 1) % withNotes.length];
  await prisma.pod.update({ where: { id: alert.podId }, data: { lastShownMessageUserId: next.id } });
  await postMessage({
    podId: alert.podId,
    userId: next.id,
    messageText: next.availabilityMessage!.trim(),
    alertId: alert.id,
    isCrisisResponse: true,
    isAutoReply: true,
  });
}

/** Counts a real reply to someone else's request, and rewards a quick first one. */
export async function recordSupportReply(userId: string, alertId: string): Promise<void> {
  const alert = await prisma.crisisAlert.update({
    where: { id: alertId },
    data: { responseCount: { increment: 1 } },
    select: { createdAt: true },
  });
  if (Date.now() - alert.createdAt.getTime() <= INSTANT_REPLY_MS) {
    await prisma.achievement.createMany({
      data: [{ userId, badgeType: 'INSTANT_RESPONDER' }],
      skipDuplicates: true,
    });
  }
}
