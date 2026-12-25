import { goalLabel } from './goals';
import { prisma } from './prisma';

/**
 * Matched pods with people in them, by days on track per member so small pods are not at a
 * disadvantage. Private and companion pods never appear. Nothing here identifies a member.
 */
export async function leaderboard(ownPodId: string | null) {
  const pods = await prisma.pod.findMany({
    where: { podType: 'REAL', isPrivate: false, totalStreak: { gt: 0 } },
    select: { id: true, name: true, totalStreak: true, goalCategory: true, _count: { select: { members: true } } },
    orderBy: { totalStreak: 'desc' },
    take: 200,
  });
  return pods
    .filter((p) => p._count.members >= 2)
    .map((p) => ({
      id: p.id,
      name: p.name,
      goal: goalLabel(p.goalCategory),
      members: p._count.members,
      totalStreak: p.totalStreak,
      average: Math.round((p.totalStreak / p._count.members) * 10) / 10,
      isMine: p.id === ownPodId,
    }))
    .sort((a, b) => b.average - a.average || b.totalStreak - a.totalStreak)
    .slice(0, 50);
}
