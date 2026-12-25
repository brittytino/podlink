import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { hashPassword } from '@/lib/password';
import { prisma } from '@/lib/prisma';
import { clientIp, limit } from '@/lib/rate-limit';
import { hashToken } from '@/lib/tokens';
import { password } from '@/lib/validation';

export const POST = route(async (req) => {
  await limit('token', clientIp(req.headers));
  const body = await readBody(req, z.object({ token: z.string().min(1).max(200), password }));
  const { count } = await prisma.user.updateMany({
    where: { passwordResetHash: hashToken(body.token), passwordResetExpiry: { gt: new Date() } },
    data: {
      password: await hashPassword(body.password),
      passwordResetHash: null,
      passwordResetExpiry: null,
      emailVerified: true, // Opening the link proved it
      sessionVersion: { increment: 1 },
    },
  });
  if (count === 0) throw new ApiError(400, 'This link has expired or was already used. Ask for a new one.');
});
