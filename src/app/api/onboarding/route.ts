import { z } from 'zod';
import { readBody, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';
import { availability, displayName, goal, timezone } from '@/lib/validation';

const Body = z.object({ displayName, timezone, availability, goal });

/** Saves the answers. Choosing a pod is the next step, on its own. */
export const POST = route(async (req) => {
  const user = await requireUser();
  await limit('write', user.id);
  const body = await readBody(req, Body);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      displayName: body.displayName,
      timezone: body.timezone,
      availabilityHours: body.availability,
      goalType: body.goal.goalType,
      goalCategory: body.goal.goalCategory,
      goalDescription: body.goal.goalDescription || null,
      onboardingComplete: true,
    },
  });
});
