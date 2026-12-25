import { after } from 'next/server';
import { companionReply } from './ai';
import { goalLabel } from './goals';
import { prisma } from './prisma';
import { emitToPod } from './realtime';
import { messageSelect, toMessage, type Message } from './serializers';

export const MESSAGE_MAX = 2000;
export const PAGE_SIZE = 40;

/** People this member has blocked. Their messages are left out for the blocker only. */
export async function blockedIds(userId: string): Promise<string[]> {
  const rows = await prisma.userBlock.findMany({ where: { blockerId: userId }, select: { blockedId: true } });
  return rows.map((r) => r.blockedId);
}

export async function listMessages(
  viewer: { id: string; podId: string },
  before?: string,
): Promise<{ messages: Message[]; hasMore: boolean }> {
  const cursor = before
    ? await prisma.podMessage.findFirst({
        where: { id: before, podId: viewer.podId },
        select: { id: true, createdAt: true },
      })
    : null;
  const rows = await prisma.podMessage.findMany({
    where: {
      podId: viewer.podId,
      userId: { notIn: await blockedIds(viewer.id) },
      ...(cursor && {
        OR: [
          { createdAt: { lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { lt: cursor.id } },
        ],
      }),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: PAGE_SIZE + 1,
    select: messageSelect,
  });
  return { messages: rows.slice(0, PAGE_SIZE).reverse().map(toMessage), hasMore: rows.length > PAGE_SIZE };
}

export async function postMessage(data: {
  podId: string;
  userId: string;
  messageText: string;
  imageUrl?: string | null;
  alertId?: string | null;
  isCrisisResponse?: boolean;
  isAutoReply?: boolean;
}): Promise<Message> {
  const message = toMessage(await prisma.podMessage.create({ data, select: messageSelect }));
  await emitToPod(data.podId, 'message:new', message);
  return message;
}

/** Lets the companion answer once the member's own request has finished. Does nothing in human pods. */
export async function scheduleCompanionReply(podId: string, alertId?: string): Promise<void> {
  const companion = await prisma.user.findFirst({ where: { podId, isAI: true }, select: { id: true, displayName: true } });
  if (!companion) return;
  after(async () => {
    await emitToPod(podId, 'typing', { userId: companion.id, name: companion.displayName });
    const [recent, member] = await Promise.all([
      prisma.podMessage.findMany({
        where: { podId, isDeleted: false },
        orderBy: { createdAt: 'desc' },
        take: 16,
        select: { userId: true, messageText: true },
      }),
      prisma.user.findFirst({
        where: { podId, isAI: false },
        select: { displayName: true, goalCategory: true, goalDescription: true },
      }),
    ]);
    const history = recent
      .reverse()
      .filter((m) => m.messageText)
      .map((m) => ({ fromCompanion: m.userId === companion.id, text: m.messageText }));
    const goal = [goalLabel(member?.goalCategory), member?.goalDescription].filter(Boolean).join('. ');
    const reply = await companionReply(member?.displayName ?? 'friend', goal || null, history);
    // The member may have left while the reply was being written
    if ((await prisma.pod.count({ where: { id: podId } })) === 0) return;
    await postMessage({
      podId,
      userId: companion.id,
      messageText: reply,
      alertId,
      isCrisisResponse: Boolean(alertId),
    });
  });
}
