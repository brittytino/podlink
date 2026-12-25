import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { clientIp, limit } from '@/lib/rate-limit';
import { hashToken } from '@/lib/tokens';

/** A POST from the page, not the link itself, so mail scanners that open links don't use it up. */
export const POST = route(async (req) => {
  await limit('token', clientIp(req.headers));
  const { token } = await readBody(req, z.object({ token: z.string().min(1).max(200) }));
  const { count } = await prisma.user.updateMany({
    where: { verificationToken: hashToken(token), verificationTokenExpiry: { gt: new Date() } },
    data: { emailVerified: true, verificationToken: null, verificationTokenExpiry: null },
  });
  if (count === 0) throw new ApiError(400, 'This link has expired or was already used. Ask for a new one below.');
});
