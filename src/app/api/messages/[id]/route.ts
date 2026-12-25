import { ApiError, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { emitToPod } from '@/lib/realtime';
import { requirePodMember } from '@/lib/session';
import { removeUpload } from '@/lib/uploads';

/** Members can delete their own messages. The words are erased, not just hidden. */
export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requirePodMember();
  const message = await prisma.podMessage.findFirst({
    where: { id, podId: user.podId, userId: user.id, isDeleted: false },
  });
  if (!message) throw new ApiError(404, 'That message is already gone.');
  await prisma.podMessage.update({
    where: { id },
    data: { isDeleted: true, deletedReason: 'author', messageText: '', imageUrl: null },
  });
  await removeUpload(message.imageUrl);
  await emitToPod(user.podId, 'message:deleted', { id });
});
