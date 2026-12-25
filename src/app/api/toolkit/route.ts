import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';
import { id } from '@/lib/validation';

const MAX_ITEMS = 50;

const Item = z.object({
  title: z.string().trim().min(1, 'Give it a short title.').max(80, 'Titles can be up to 80 characters.'),
  description: z.string().trim().max(1000, 'Keep it under 1000 characters.').default(''),
});

export const POST = route(async (req) => {
  const user = await requireUser();
  await limit('write', user.id);
  const body = await readBody(req, Item);
  const { _count, _max } = await prisma.crisisToolkitItem.aggregate({
    where: { userId: user.id },
    _count: true,
    _max: { orderPosition: true },
  });
  if (_count >= MAX_ITEMS) throw new ApiError(409, `A toolkit can hold ${MAX_ITEMS} things. Remove one first.`);
  const item = await prisma.crisisToolkitItem.create({
    data: { ...body, userId: user.id, orderPosition: (_max.orderPosition ?? -1) + 1 },
    select: { id: true, title: true, description: true },
  });
  return { item };
});

/** Saves a new order. Ids that are not the member's own are ignored. */
export const PUT = route(async (req) => {
  const user = await requireUser();
  await limit('write', user.id);
  const { order } = await readBody(req, z.object({ order: z.array(id).max(MAX_ITEMS) }));
  await prisma.$transaction(
    order.map((itemId, orderPosition) =>
      prisma.crisisToolkitItem.updateMany({ where: { id: itemId, userId: user.id }, data: { orderPosition } }),
    ),
  );
});
