import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';

const Body = z.object({
  title: z.string().trim().min(1, 'Give it a short title.').max(80, 'Titles can be up to 80 characters.'),
  description: z.string().trim().max(1000, 'Keep it under 1000 characters.'),
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  await limit('write', user.id);
  const { count } = await prisma.crisisToolkitItem.updateMany({
    where: { id, userId: user.id },
    data: await readBody(req, Body),
  });
  if (count === 0) throw new ApiError(404, 'That isn’t in your toolkit any more.');
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const user = await requireUser();
  await prisma.crisisToolkitItem.deleteMany({ where: { id, userId: user.id } });
});
