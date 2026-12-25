import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { ApiError } from './api';
import { aiConfigured, COMPANION_NAME } from './ai';
import { refreshPodStreak } from './check-ins';
import type { GoalType } from './goals';
import { parseAvailability, rankPods, type Seeker } from './matching';
import { normalizeInviteCode, randomInviteCode, randomPodName } from './names';
import { prisma, type Tx } from './prisma';

export const MATCHED_POD_SIZE = 5;
export const MAX_PRIVATE_POD_SIZE = 12;
const QUIET_AFTER_DAYS = 14;

export interface Joiner {
  id: string;
  podId: string | null;
  goalType: GoalType | null;
  goalCategory: string | null;
  timezone: string;
  availabilityHours: Prisma.JsonValue;
}

const TX = { timeout: 15_000, maxWait: 10_000 };

/** Matching runs one at a time, so two people looking at once meet instead of each starting a pod. */
const lockMatching = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('podlink:matching'))`;

const lockPod = (tx: Tx, podId: string) => tx.$queryRaw`SELECT id FROM pods WHERE id = ${podId} FOR UPDATE`;

async function enter(tx: Tx, userId: string, podId: string) {
  await tx.user.update({ where: { id: userId }, data: { podId, podLastReadAt: new Date() } });
  await refreshPodStreak(tx, podId);
}

/** Takes a member out of their pod, hands the pod on if they owned it, and removes it once empty. */
export async function exitPod(tx: Tx, userId: string, podId: string) {
  await lockPod(tx, podId);
  await tx.user.updateMany({ where: { id: userId, podId }, data: { podId: null, podLastReadAt: null } });
  await tx.crisisAlert.updateMany({
    where: { userId, podId, status: 'ACTIVE' },
    data: { status: 'RESOLVED', resolvedAt: new Date() },
  });
  const [pod, next] = await Promise.all([
    tx.pod.findUnique({ where: { id: podId }, select: { ownerId: true, isPrivate: true } }),
    tx.user.findFirst({ where: { podId, isAI: false }, orderBy: { createdAt: 'asc' }, select: { id: true } }),
  ]);
  if (!pod) return;
  if (!next) {
    await tx.user.deleteMany({ where: { podId, isAI: true } });
    await tx.pod.delete({ where: { id: podId } });
    return;
  }
  if (pod.isPrivate && (pod.ownerId === userId || !pod.ownerId)) {
    await tx.pod.update({ where: { id: podId }, data: { ownerId: next.id } });
  }
  await refreshPodStreak(tx, podId);
}

export interface Moved {
  podId: string;
  leftPodId: string | null;
}

/** Finds the best open pod for someone, or starts one that later members will be matched into. */
export async function matchIntoPod(user: Joiner): Promise<Moved> {
  const seeker: Seeker = {
    goalType: user.goalType,
    goalCategory: user.goalCategory,
    timezone: user.timezone,
    availability: parseAvailability(user.availabilityHours),
  };
  return prisma.$transaction(async (tx) => {
    await lockMatching(tx);
    const blocks = await tx.userBlock.findMany({
      where: { OR: [{ blockerId: user.id }, { blockedId: user.id }] },
      select: { blockerId: true, blockedId: true },
    });
    const avoid = blocks.map((b) => (b.blockerId === user.id ? b.blockedId : b.blockerId));
    const lately = new Date(Date.now() - QUIET_AFTER_DAYS * 86_400_000);

    const open = await tx.pod.findMany({
      where: {
        podType: 'REAL',
        isPrivate: false,
        ...(user.podId && { id: { not: user.podId } }),
        members: { some: { isAI: false }, none: { id: { in: avoid } } },
        // A pod where nobody has shown up for two weeks is no place to send someone new
        OR: [
          { createdAt: { gt: lately } },
          { members: { some: { lastCheckIn: { gt: lately } } } },
          { messages: { some: { createdAt: { gt: lately } } } },
        ],
      },
      select: {
        id: true,
        goalType: true,
        goalCategory: true,
        maxMembers: true,
        members: { select: { timezone: true, availabilityHours: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    const ranked = rankPods(
      seeker,
      open
        .filter((pod) => pod.members.length < Math.min(pod.maxMembers, MATCHED_POD_SIZE))
        .map((pod) => ({
          ...pod,
          members: pod.members.map((m) => ({
            timezone: m.timezone,
            availability: parseAvailability(m.availabilityHours),
          })),
        })),
    );

    let podId = ranked[0]?.id;
    if (!podId) {
      const alone =
        user.podId && (await tx.user.count({ where: { podId: user.podId, isAI: false, id: { not: user.id } } })) === 0;
      const current = user.podId && (await tx.pod.findUnique({ where: { id: user.podId } }));
      // Already first in line in an open pod: stay there rather than swap it for an identical one
      if (alone && current && !current.isPrivate && current.podType === 'REAL') {
        return { podId: current.id, leftPodId: null };
      }
      const pod = await tx.pod.create({
        data: {
          name: randomPodName(),
          goalType: user.goalType,
          goalCategory: user.goalCategory,
          maxMembers: MATCHED_POD_SIZE,
        },
      });
      podId = pod.id;
    }
    if (user.podId) await exitPod(tx, user.id, user.podId);
    await enter(tx, user.id, podId);
    return { podId, leftPodId: user.podId };
  }, TX);
}

export async function createPrivatePod(user: Joiner, name: string, maxMembers = 6): Promise<Moved> {
  return prisma.$transaction(async (tx) => {
    const pod = await tx.pod.create({
      data: {
        name,
        isPrivate: true,
        ownerId: user.id,
        inviteCode: randomInviteCode(),
        maxMembers,
        goalType: user.goalType,
        goalCategory: user.goalCategory,
      },
    });
    if (user.podId) await exitPod(tx, user.id, user.podId);
    await enter(tx, user.id, pod.id);
    return { podId: pod.id, leftPodId: user.podId };
  }, TX);
}

export async function joinWithCode(user: Joiner, code: string): Promise<Moved> {
  return prisma.$transaction(async (tx) => {
    const found = await tx.pod.findUnique({ where: { inviteCode: normalizeInviteCode(code) } });
    if (!found) throw new ApiError(404, 'That invite code doesn’t match a pod. It may have been changed.');
    if (found.id === user.podId) return { podId: found.id, leftPodId: null };
    await lockPod(tx, found.id);
    const members = await tx.user.count({ where: { podId: found.id, isAI: false } });
    if (members >= found.maxMembers) throw new ApiError(409, 'That pod is full.');
    if (user.podId) await exitPod(tx, user.id, user.podId);
    await enter(tx, user.id, found.id);
    return { podId: found.id, leftPodId: user.podId };
  }, TX);
}

export async function startCompanionPod(user: Joiner): Promise<Moved> {
  if (!aiConfigured()) throw new ApiError(409, 'The AI companion is not set up on this server.');
  return prisma.$transaction(async (tx) => {
    const pod = await tx.pod.create({
      data: {
        name: `You and ${COMPANION_NAME}`,
        podType: 'AI',
        isPrivate: true,
        maxMembers: 1,
        goalType: user.goalType,
        goalCategory: user.goalCategory,
      },
    });
    const id = randomUUID();
    const companion = await tx.user.create({
      data: {
        id,
        email: `companion-${id}@podlink.invalid`,
        username: `companion_${id.replaceAll('-', '')}`,
        fullName: COMPANION_NAME,
        displayName: COMPANION_NAME,
        isAI: true,
        onboardingComplete: true,
        availabilityHours: {},
        podId: pod.id,
      },
    });
    await tx.podMessage.create({
      data: {
        podId: pod.id,
        userId: companion.id,
        messageText:
          `Hi, I'm ${COMPANION_NAME}, an AI companion. I'm not a person and I'm not a therapist, but I'm here at any ` +
          'hour to listen and help you plan the next small step. What made you want to start?',
      },
    });
    if (user.podId) await exitPod(tx, user.id, user.podId);
    await enter(tx, user.id, pod.id);
    return { podId: pod.id, leftPodId: user.podId };
  }, TX);
}

export async function leavePod(userId: string, podId: string): Promise<void> {
  await prisma.$transaction((tx) => exitPod(tx, userId, podId), TX);
}
