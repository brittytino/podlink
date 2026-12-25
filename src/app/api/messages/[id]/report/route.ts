import { after } from 'next/server';
import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { isClearlyAbusive } from '@/lib/moderation';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { removeMessage } from '@/lib/reports';
import { requirePodMember } from '@/lib/session';

const Body = z.object({ reason: z.string().trim().max(500, 'Keep it under 500 characters.').optional() });

/** Puts a message in front of a moderator. The person who wrote it is never told who reported it. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requirePodMember();
  await limit('report', user.id);
  const { reason } = await readBody(req, Body);
  const message = await prisma.podMessage.findFirst({
    where: { id, podId: user.podId, isDeleted: false },
    select: { messageText: true, userId: true },
  });
  if (!message) throw new ApiError(404, 'That message is already gone.');
  if (message.userId === user.id) throw new ApiError(400, 'You can delete your own message instead.');
  await prisma.messageReport.upsert({
    where: { messageId_reportedBy: { messageId: id, reportedBy: user.id } },
    create: { messageId: id, reportedBy: user.id, reason: reason || null },
    update: { reason: reason || null },
  });
  after(async () => {
    if (await isClearlyAbusive(message.messageText)) await removeMessage(id, null);
  });
});
