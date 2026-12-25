import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { goalLabel } from '@/lib/goals';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { requireUser } from '@/lib/session';
import { availability, awayNote, displayName, goal, timezone } from '@/lib/validation';

const Body = z.object({
  displayName: displayName.optional(),
  timezone: timezone.optional(),
  availability: availability.optional(),
  awayNote: awayNote.optional(),
  goal: goal.optional(),
  remindersEnabled: z.boolean().optional(),
  reminderHour: z.number().int().min(0).max(23).optional(),
});

export const PATCH = route(async (req) => {
  const user = await requireUser();
  await limit('write', user.id);
  const body = await readBody(req, Body);
  if (body.goal && !goalLabel(body.goal.goalCategory)) throw new ApiError(400, 'Pick a goal from the list.');
  await prisma.user.update({
    where: { id: user.id },
    data: {
      displayName: body.displayName,
      timezone: body.timezone,
      availabilityHours: body.availability,
      availabilityMessage: body.awayNote === undefined ? undefined : body.awayNote || null,
      remindersEnabled: body.remindersEnabled,
      reminderHour: body.reminderHour,
      ...(body.goal && {
        goalType: body.goal.goalType,
        goalCategory: body.goal.goalCategory,
        goalDescription: body.goal.goalDescription || null,
      }),
    },
  });
  if (user.podId && (body.displayName || body.goal)) await emitToPod(user.podId, 'pod:changed', {});
});
