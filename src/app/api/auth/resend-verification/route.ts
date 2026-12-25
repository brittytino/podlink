import { z } from 'zod';
import { readBody, route } from '@/lib/api';
import { sendVerificationEmail } from '@/lib/email';
import { prisma } from '@/lib/prisma';
import { clientIp, limit, withinLimit } from '@/lib/rate-limit';
import { newToken } from '@/lib/tokens';
import { email } from '@/lib/validation';

/** Answers the same whether or not the account exists. */
export const POST = route(async (req) => {
  await limit('email:ip', clientIp(req.headers));
  const body = await readBody(req, z.object({ email }));
  if (!(await withinLimit('email:address', body.email))) return;
  const link = newToken();
  const { count } = await prisma.user.updateMany({
    where: { email: body.email, emailVerified: false, isAI: false },
    data: { verificationToken: link.hash, verificationTokenExpiry: new Date(Date.now() + 86_400_000) },
  });
  if (count > 0) await sendVerificationEmail(body.email, link.token);
});
