import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { createPrivatePod, joinWithCode, matchIntoPod, MAX_PRIVATE_POD_SIZE, startCompanionPod, type Moved } from '@/lib/pods';
import { limit } from '@/lib/rate-limit';
import { emitToPod, syncMember } from '@/lib/realtime';
import { requireUser } from '@/lib/session';
import { podName } from '@/lib/validation';

const Body = z.discriminatedUnion('how', [
  z.object({ how: z.literal('match') }),
  z.object({ how: z.literal('companion') }),
  z.object({ how: z.literal('code'), code: z.string().trim().min(4, 'Enter the invite code.').max(40) }),
  z.object({
    how: z.literal('create'),
    name: podName,
    maxMembers: z.number().int().min(2).max(MAX_PRIVATE_POD_SIZE).default(6),
  }),
]);

/** Moves the member into a pod. Someone can be in one pod at a time, so this leaves any other. */
export const POST = route(async (req) => {
  const user = await requireUser();
  if (!user.onboardingComplete) throw new ApiError(409, 'Finish setting up your profile first.');
  const body = await readBody(req, Body);
  await limit(body.how === 'code' ? 'invite' : 'match', user.id);

  let moved: Moved;
  if (body.how === 'match') moved = await matchIntoPod(user);
  else if (body.how === 'companion') moved = await startCompanionPod(user);
  else if (body.how === 'code') moved = await joinWithCode(user, body.code);
  else moved = await createPrivatePod(user, body.name, body.maxMembers);

  await syncMember(user.id, moved.podId);
  await emitToPod(moved.podId, 'pod:changed', {});
  if (moved.leftPodId) await emitToPod(moved.leftPodId, 'pod:changed', {});
  return { podId: moved.podId };
});
