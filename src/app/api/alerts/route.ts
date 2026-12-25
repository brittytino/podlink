import { after } from 'next/server';
import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { postAwayNote } from '@/lib/alerts';
import { postMessage, scheduleCompanionReply } from '@/lib/chat';
import { checkText } from '@/lib/moderation';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { sendPush } from '@/lib/push';
import { alertSelect, toAlert } from '@/lib/serializers';
import { requirePodMember } from '@/lib/session';

const Body = z.object({ message: z.string().trim().max(500, 'Keep it under 500 characters.').optional() });

/** Asks the pod for support. Pressing it again while a request is open returns the open one. */
export const POST = route(async (req) => {
  const user = await requirePodMember();
  const body = await readBody(req, Body);
  const open = await prisma.crisisAlert.findFirst({
    where: { userId: user.id, podId: user.podId, status: 'ACTIVE' },
    select: alertSelect,
  });
  if (open) return { alert: toAlert(open), alreadyOpen: true };

  await limit('alert', user.id);
  if (body.message) {
    const verdict = checkText(body.message);
    if (!verdict.allowed) throw new ApiError(422, verdict.reason, 'blocked');
  }
  const row = await prisma.crisisAlert.create({
    data: { userId: user.id, podId: user.podId, message: body.message || null },
    select: alertSelect,
  });
  const alert = toAlert(row);
  await emitToPod(user.podId, 'alert:new', alert);
  await postMessage({
    podId: user.podId,
    userId: user.id,
    messageText: body.message || 'I could use some support right now.',
    alertId: row.id,
  });
  await scheduleCompanionReply(user.podId, row.id);
  after(async () => {
    const others = await prisma.user.findMany({
      where: { podId: user.podId, isAI: false, id: { not: user.id }, blocksMade: { none: { blockedId: user.id } } },
      select: { id: true },
    });
    await Promise.all([
      postAwayNote({ id: row.id, podId: user.podId, userId: user.id }),
      sendPush(
        others.map((o) => o.id),
        { title: 'Someone in your pod could use support', body: 'Open the chat to reply.', path: '/pod', tag: `alert-${row.id}` },
      ),
    ]);
  });
  return { alert, alreadyOpen: false };
});
