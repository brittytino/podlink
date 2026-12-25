import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { passwordMatches } from '@/lib/password';
import { exitPod } from '@/lib/pods';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod, syncMember } from '@/lib/realtime';
import { requireUser } from '@/lib/session';
import { removeUpload } from '@/lib/uploads';

/** Deletes the account and everything in it. There is no undo and no copy kept. */
export const DELETE = route(async (req) => {
  const user = await requireUser();
  await limit('sensitive', user.id);
  const body = await readBody(req, z.object({ password: z.string().optional(), confirm: z.string().optional() }));

  const { password } = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { password: true } });
  if (password) {
    if (!body.password || !(await passwordMatches(body.password, password))) {
      throw new ApiError(403, 'That isn’t your current password.');
    }
  } else if (body.confirm !== 'delete my account') {
    throw new ApiError(400, 'Type “delete my account” to confirm.');
  }

  const images = await prisma.podMessage.findMany({
    where: { userId: user.id, imageUrl: { not: null } },
    select: { imageUrl: true },
  });
  await prisma.$transaction(async (tx) => {
    if (user.podId) await exitPod(tx, user.id, user.podId);
    await tx.user.delete({ where: { id: user.id } });
  });
  await Promise.all([user.avatarUrl, ...images.map((m) => m.imageUrl)].map(removeUpload));
  await syncMember(user.id, null);
  if (user.podId) await emitToPod(user.podId, 'pod:changed', {});
});
