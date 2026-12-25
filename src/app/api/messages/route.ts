import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { recordSupportReply } from '@/lib/alerts';
import { listMessages, MESSAGE_MAX, postMessage, scheduleCompanionReply } from '@/lib/chat';
import { checkText } from '@/lib/moderation';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { mayBeInDanger } from '@/lib/safety';
import { requirePodMember } from '@/lib/session';
import { isPodImage } from '@/lib/uploads';
import { id } from '@/lib/validation';

/** Newest page first; pass `before` to go further back. Opening the first page marks the chat read. */
export const GET = route(async (req) => {
  const user = await requirePodMember();
  const before = req.nextUrl.searchParams.get('before') ?? undefined;
  const page = await listMessages(user, before && id.parse(before));
  if (!before) await prisma.user.update({ where: { id: user.id }, data: { podLastReadAt: new Date() } });
  return page;
});

const Body = z.object({
  text: z.string().trim().max(MESSAGE_MAX, `Messages can be up to ${MESSAGE_MAX} characters.`).default(''),
  imageUrl: z.string().max(500).optional(),
  alertId: id.optional(),
});

export const POST = route(async (req) => {
  const user = await requirePodMember();
  await limit('message', user.id);
  const body = await readBody(req, Body);
  if (!body.text && !body.imageUrl) throw new ApiError(400, 'Write something first.');
  if (body.imageUrl && !isPodImage(body.imageUrl, user.podId)) throw new ApiError(400, 'Upload the picture again.');
  const verdict = checkText(body.text);
  if (!verdict.allowed) throw new ApiError(422, verdict.reason, 'blocked');

  const alert = body.alertId
    ? await prisma.crisisAlert.findFirst({ where: { id: body.alertId, podId: user.podId, status: 'ACTIVE' } })
    : null;
  const helping = alert !== null && alert.userId !== user.id;
  const message = await postMessage({
    podId: user.podId,
    userId: user.id,
    messageText: body.text,
    imageUrl: body.imageUrl,
    alertId: alert?.id,
    isCrisisResponse: helping,
  });
  if (helping) await recordSupportReply(user.id, alert.id);
  await scheduleCompanionReply(user.podId);
  // Told only to the person who wrote it
  return { message, showHelp: mayBeInDanger(body.text) };
});
