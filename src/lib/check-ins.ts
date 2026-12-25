import type { BadgeType } from '@prisma/client';
import { ApiError } from './api';
import { dateToDay, dayToDate, localDay, type Day } from './calendar';
import { prisma, type Db, type Tx } from './prisma';
import {
  currentStreak,
  liveStreak,
  longestStreak,
  restoreOptions,
  RESTORES_PER_MONTH,
  type DayRecord,
} from './streaks';

async function dayRecords(db: Db, userId: string): Promise<DayRecord[]> {
  const rows = await db.checkIn.findMany({ where: { userId }, select: { date: true, stayedOnTrack: true } });
  return rows.map((r) => ({ day: dateToDay(r.date), onTrack: r.stayedOnTrack }));
}

export async function refreshPodStreak(db: Db, podId: string): Promise<void> {
  await db.$executeRaw`
    UPDATE pods SET total_streak = COALESCE(
      (SELECT SUM(current_streak) FROM users WHERE pod_id = ${podId}), 0)
    WHERE id = ${podId}`;
}

/** Works the member's numbers out again from their check-ins, which are the only source of truth. */
async function refreshMember(tx: Tx, userId: string, podId: string | null, today: Day) {
  const records = await dayRecords(tx, userId);
  const streak = currentStreak(records, today);
  const longest = longestStreak(records);
  const lastSuccess = records.filter((r) => r.onTrack).map((r) => r.day).sort().at(-1);
  await tx.user.update({
    where: { id: userId },
    data: {
      currentStreak: streak,
      longestStreak: longest,
      lastSuccessfulDay: lastSuccess ? dayToDate(lastSuccess) : null,
    },
  });
  if (podId) await refreshPodStreak(tx, podId);
  return { records, streak, longest };
}

async function award(tx: Tx, userIds: string[], badgeType: BadgeType): Promise<number> {
  const { count } = await tx.achievement.createMany({
    data: userIds.map((userId) => ({ userId, badgeType })),
    skipDuplicates: true,
  });
  return count;
}

const lockMember = (tx: Tx, userId: string) => tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

interface Member {
  id: string;
  podId: string | null;
  timezone: string;
}

/** Saves today's answer. Answering again the same day replaces it, so a mis-tap is easy to fix. */
export async function checkIn(
  member: Member,
  answer: { onTrack: boolean; mood?: number | null; note?: string | null },
  now = new Date(),
) {
  const today = localDay(now, member.timezone);
  return prisma.$transaction(async (tx) => {
    await lockMember(tx, member.id);
    const date = dayToDate(today);
    const data = {
      stayedOnTrack: answer.onTrack,
      mood: answer.mood ?? null,
      note: answer.note?.trim() || null,
    };
    await tx.checkIn.upsert({
      where: { userId_date: { userId: member.id, date } },
      create: { userId: member.id, date, ...data },
      update: data,
    });
    await tx.user.update({ where: { id: member.id }, data: { lastCheckIn: now } });
    const { records, streak, longest } = await refreshMember(tx, member.id, member.podId, today);

    const badges: BadgeType[] = [];
    const give = async (badge: BadgeType, earned: boolean) => {
      if (earned && (await award(tx, [member.id], badge))) badges.push(badge);
    };
    await give('FIRST_CHECK_IN', true);
    await give('SEVEN_DAY_STREAK', longest >= 7);
    await give('THIRTY_DAY_STREAK', longest >= 30);
    await give('HUNDRED_DAY_STREAK', longest >= 100);
    // Three days in a row again, after a day that did not go to plan
    await give('COMEBACK', streak >= 3 && records.some((r) => !r.onTrack && r.day < today));

    let podComplete = false;
    if (member.podId && answer.onTrack) {
      const humans = await tx.user.findMany({
        where: { podId: member.podId, isAI: false },
        select: { id: true, timezone: true, checkIns: { orderBy: { date: 'desc' }, take: 1 } },
      });
      podComplete =
        humans.length >= 2 &&
        humans.every(({ timezone, checkIns: [latest] }) =>
          Boolean(latest?.stayedOnTrack && dateToDay(latest.date) === localDay(now, timezone)),
        );
      if (podComplete) {
        const first = await award(tx, humans.map((h) => h.id), 'POD_CHAMPION');
        if (first && !badges.includes('POD_CHAMPION')) badges.push('POD_CHAMPION');
      }
    }
    return { day: today, onTrack: answer.onTrack, streak, longest, badges, podComplete };
  });
}

async function restoresUsedThisMonth(db: Db, userId: string, today: Day): Promise<number> {
  const [year, month] = today.split('-').map(Number);
  return db.streakRestore.count({ where: { userId, year, month } });
}

export async function restoreDay(member: Member, day: Day, now = new Date()) {
  const today = localDay(now, member.timezone);
  return prisma.$transaction(async (tx) => {
    await lockMember(tx, member.id);
    if ((await restoresUsedThisMonth(tx, member.id, today)) >= RESTORES_PER_MONTH) {
      throw new ApiError(409, `You have used all ${RESTORES_PER_MONTH} restores for this month.`);
    }
    const option = restoreOptions(await dayRecords(tx, member.id), today).find((o) => o.day === day);
    if (!option) throw new ApiError(409, 'That day can’t be restored.');

    const date = dayToDate(day);
    await tx.checkIn.upsert({
      where: { userId_date: { userId: member.id, date } },
      create: { userId: member.id, date, stayedOnTrack: true, restored: true },
      update: { stayedOnTrack: true, restored: true },
    });
    const { streak, longest } = await refreshMember(tx, member.id, member.podId, today);
    const [year, month] = today.split('-').map(Number);
    await tx.streakRestore.create({
      data: { userId: member.id, restoredDate: date, streakAtRestore: streak, month, year },
    });
    return { day, streak, longest };
  });
}

/** Everything the dashboard and progress pages show about one member's days. */
export async function progressFor(member: Member & { longestStreak: number }, days: number, now = new Date()) {
  const today = localDay(now, member.timezone);
  const [rows, used, achievements] = await Promise.all([
    prisma.checkIn.findMany({ where: { userId: member.id }, orderBy: { date: 'asc' } }),
    restoresUsedThisMonth(prisma, member.id, today),
    prisma.achievement.findMany({ where: { userId: member.id }, orderBy: { earnedAt: 'asc' } }),
  ]);
  const records = rows.map((r) => ({ day: dateToDay(r.date), onTrack: r.stayedOnTrack }));
  const restoresLeft = Math.max(0, RESTORES_PER_MONTH - used);
  return {
    today,
    streak: currentStreak(records, today),
    longest: Math.max(longestStreak(records), member.longestStreak),
    totalOnTrack: records.filter((r) => r.onTrack).length,
    totalCheckIns: records.length,
    checkedInToday: records.find((r) => r.day === today)?.onTrack ?? null,
    restoresLeft,
    restoreOptions: restoresLeft > 0 ? restoreOptions(records, today) : [],
    badges: achievements.map((a) => ({ type: a.badgeType, earnedAt: a.earnedAt.toISOString() })),
    days: rows.slice(-days).map((r) => ({
      day: dateToDay(r.date),
      onTrack: r.stayedOnTrack,
      restored: r.restored,
      mood: r.mood,
      note: r.note,
    })),
  };
}

export type Progress = Awaited<ReturnType<typeof progressFor>>;

export const memberStreak = (
  user: { currentStreak: number; lastSuccessfulDay: Date | null; timezone: string },
  now = new Date(),
) =>
  liveStreak(
    user.currentStreak,
    user.lastSuccessfulDay && dateToDay(user.lastSuccessfulDay),
    localDay(now, user.timezone),
  );

/** Saves the end of streaks that ran out, so pod totals and the leaderboard stay right. */
export async function expireStreaks(now = new Date()): Promise<number> {
  const stale = await prisma.user.findMany({
    where: {
      currentStreak: { gt: 0 },
      OR: [{ lastSuccessfulDay: null }, { lastSuccessfulDay: { lt: new Date(now.getTime() - 86_400_000) } }],
    },
    select: { id: true, podId: true, currentStreak: true, lastSuccessfulDay: true, timezone: true },
  });
  const over = stale.filter((u) => memberStreak(u, now) === 0);
  if (over.length === 0) return 0;
  await prisma.user.updateMany({
    // Unchanged since it was read, in case someone checked in meanwhile
    where: { OR: over.map((u) => ({ id: u.id, lastSuccessfulDay: u.lastSuccessfulDay })) },
    data: { currentStreak: 0 },
  });
  for (const podId of new Set(over.flatMap((u) => u.podId ?? []))) await refreshPodStreak(prisma, podId);
  return over.length;
}
