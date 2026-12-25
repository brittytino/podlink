import { z } from 'zod';
import { ApiError, readBody, route } from '@/lib/api';
import { exitPod } from '@/lib/pods';
import { prisma } from '@/lib/prisma';
import { emitToPod, syncMember } from '@/lib/realtime';
import { removeMessage } from '@/lib/reports';
import { requireAdmin } from '@/lib/session';

const Body = z.object({ action: z.enum(['dismiss', 'remove', 'suspend']) });

export const POST = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireAdmin();
  const { action } = await readBody(req, Body);
  const report = await prisma.messageReport.findUnique({
    where: { id },
    include: { message: { select: { id: true, userId: true, user: { select: { role: true, isAI: true, podId: true } } } } },
  });
  if (!report) throw new ApiError(404, 'That report is gone.');

  if (action === 'dismiss') {
    await prisma.messageReport.updateMany({
      where: { messageId: report.messageId, status: 'PENDING' },
      data: { status: 'DISMISSED', resolvedAt: new Date(), resolvedBy: admin.id },
    });
    return;
  }

  const { user, userId } = report.message;
  if (action === 'suspend' && (user.role === 'ADMIN' || user.isAI)) {
    throw new ApiError(409, 'That account can’t be suspended from here.');
  }
  await removeMessage(report.messageId, admin.id);
  if (action === 'suspend') {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { suspendedAt: new Date(), sessionVersion: { increment: 1 } },
      });
      if (user.podId) await exitPod(tx, userId, user.podId);
    });
    await syncMember(userId, null);
    if (user.podId) await emitToPod(user.podId, 'pod:changed', {});
  }
});
