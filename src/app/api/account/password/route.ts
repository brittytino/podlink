import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { hashPassword, passwordMatches } from '@/lib/password';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';
import { password } from '@/lib/validation';

/** Changing the password ends every session, this one included. The page signs straight back in. */
export const POST = route(async (req) => {
  const user = await requireUser();
  await limit('sensitive', user.id);
  const body = await readBody(req, z.object({ current: z.string().optional(), password }));
  const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { password: true } });
  if (saved.password && !(await passwordMatches(body.current ?? '', saved.password))) {
    throw new ApiError(403, 'That isn’t your current password.');
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(body.password), sessionVersion: { increment: 1 } },
  });
});
