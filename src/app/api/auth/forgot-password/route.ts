import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { sendPasswordResetEmail } from '@/lib/email';
import { emailEnabled } from '@/lib/env';
import { prisma } from '@/lib/prisma';
import { clientIp, limit, withinLimit } from '@/lib/rate-limit';
import { newToken } from '@/lib/tokens';
import { email } from '@/lib/validation';

/** Answers the same whether or not the account exists. */
export const POST = route(async (req) => {
  if (!emailEnabled()) {
    throw new ApiError(409, 'This server can’t send email. Ask whoever runs it to reset your password.');
  }
  await limit('email:ip', clientIp(req.headers));
  const body = await readBody(req, z.object({ email }));
  if (!(await withinLimit('email:address', body.email))) return;
  const link = newToken();
  const { count } = await prisma.user.updateMany({
    where: { email: body.email, isAI: false, suspendedAt: null },
    data: { passwordResetHash: link.hash, passwordResetExpiry: new Date(Date.now() + 3_600_000) },
  });
  if (count > 0) await sendPasswordResetEmail(body.email, link.token);
});
