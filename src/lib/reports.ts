import { ApiError } from './api';
import { prisma } from './prisma';
import { emitToPod } from './realtime';

/**
 * Hides a reported message from the pod and closes its reports. The text stays in the database so a
 * moderator can look back at what was removed. `moderatorId` is null when the filter did it.
 */
export async function removeMessage(messageId: string, moderatorId: string | null): Promise<void> {
  const message = await prisma.podMessage.findUnique({ where: { id: messageId }, select: { podId: true } });
  if (!message) throw new ApiError(404, 'That message is gone.');
  await prisma.$transaction([
    prisma.podMessage.update({
      where: { id: messageId },
      data: { isDeleted: true, deletedReason: moderatorId ? 'moderator' : 'filter' },
    }),
    prisma.messageReport.updateMany({
      where: { messageId, status: 'PENDING' },
      data: { status: 'ACTION_TAKEN', resolvedAt: new Date(), resolvedBy: moderatorId },
    }),
  ]);
  await emitToPod(message.podId, 'message:deleted', { id: messageId });
}
