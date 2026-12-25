import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { groupReactions } from '@/lib/serializers';
import { requirePodMember } from '@/lib/session';

const ONE_EMOJI = new RegExp('^\\p{RGI_Emoji}$', 'v');
const Body = z.object({ emoji: z.string().max(40).regex(ONE_EMOJI, 'Pick an emoji.') });

/** Adds the reaction, or takes it back if it was already there. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const user = await requirePodMember();
  await limit('reaction', user.id);
  const { emoji } = await readBody(req, Body);
  const message = await prisma.podMessage.findFirst({ where: { id, podId: user.podId, isDeleted: false } });
  if (!message) throw new ApiError(404, 'That message is gone.');
  const mine = { messageId: id, userId: user.id, emoji };
  const { count } = await prisma.messageReaction.deleteMany({ where: mine });
  if (count === 0) await prisma.messageReaction.createMany({ data: [mine], skipDuplicates: true });
  const reactions = groupReactions(
    await prisma.messageReaction.findMany({ where: { messageId: id }, orderBy: { createdAt: 'asc' } }),
  );
  await emitToPod(user.podId, 'message:reactions', { id, reactions });
  return { reactions };
});
