import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { isTimeZone } from '@/lib/calendar';
import { verifyCaptcha } from '@/lib/captcha';
import { emailEnabled, signupsOpen } from '@/lib/env';
import { sendAlreadyRegisteredEmail, sendVerificationEmail } from '@/lib/email';
import { randomDisplayName, randomUsername } from '@/lib/names';
import { hashPassword } from '@/lib/password';
import { isUniqueViolation, prisma } from '@/lib/prisma';
import { clientIp, limit, withinLimit } from '@/lib/rate-limit';
import { newToken } from '@/lib/tokens';
import { email, password } from '@/lib/validation';

const Body = z.object({
  email,
  password,
  ofAge: z.literal(true, 'PodLink is for people aged 16 and over.'),
  timezone: z.string().optional(),
  captcha: z.string().optional(),
});

const DAY = 86_400_000;

export const POST = route(async (req) => {
  if (!signupsOpen()) throw new ApiError(403, 'This server isn’t taking new members right now.');
  const ip = clientIp(req.headers);
  await limit('register', ip);
  const body = await readBody(req, Body);
  await verifyCaptcha(body.captcha);

  const verify = emailEnabled();
  const link = newToken();
  const passwordHash = await hashPassword(body.password);
  const displayName = randomDisplayName();

  try {
    await prisma.user.create({
      data: {
        email: body.email,
        password: passwordHash,
        username: randomUsername(),
        displayName,
        fullName: displayName,
        timezone: isTimeZone(body.timezone) ? body.timezone : 'UTC',
        availabilityHours: { start: '08:00', end: '22:00' },
        ...(verify && { verificationToken: link.hash, verificationTokenExpiry: new Date(Date.now() + DAY) }),
      },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // With email on, the page looks the same either way, so it can't be used to find out who is here
    if (!verify) throw new ApiError(409, 'There is already an account with that email. Try signing in.');
    if (await withinLimit('email:address', body.email)) await sendAlreadyRegisteredEmail(body.email);
    return { next: 'check-email' };
  }

  if (!verify) return { next: 'sign-in' };
  await sendVerificationEmail(body.email, link.token);
  return { next: 'check-email' };
});
