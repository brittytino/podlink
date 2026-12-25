import { blockedIds } from './chat';
import { aiConfigured } from './ai';
import { ApiError } from './api';
import { goalLabel } from './goals';
import { prisma } from './prisma';
import { alertSelect, memberSelect, toAlert, toMember } from './serializers';

/** The member's own pod: who is in it, how today is going, and who has asked for support. */
export async function podFor(viewer: { id: string; podId: string }) {
  const [pod, blocked] = await Promise.all([
    prisma.pod.findUnique({
      where: { id: viewer.podId },
      include: {
        members: { select: memberSelect, orderBy: { createdAt: 'asc' } },
        crisisAlerts: { where: { status: 'ACTIVE' }, select: alertSelect, orderBy: { createdAt: 'desc' }, take: 10 },
      },
    }),
    blockedIds(viewer.id),
  ]);
  if (!pod) throw new ApiError(404, 'That pod no longer exists.');
  const members = pod.members.map((m) => toMember(m));
  const isOwner = pod.ownerId === viewer.id;
  return {
    id: pod.id,
    name: pod.name,
    kind: pod.podType === 'AI' ? ('companion' as const) : pod.isPrivate ? ('private' as const) : ('matched' as const),
    goal: goalLabel(pod.goalCategory),
    maxMembers: pod.maxMembers,
    totalStreak: members.reduce((sum, m) => sum + m.streak, 0),
    isOwner,
    ownerId: pod.ownerId,
    inviteCode: pod.isPrivate ? pod.inviteCode : null,
    members,
    alerts: pod.crisisAlerts.filter((a) => !blocked.includes(a.user.id)).map(toAlert),
    blockedIds: blocked,
    companionAvailable: aiConfigured(),
  };
}

export type PodView = Awaited<ReturnType<typeof podFor>>;
