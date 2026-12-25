import { NextResponse } from 'next/server';
import { route } from '@/lib/api';
import { dateToDay } from '@/lib/calendar';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { requireUser } from '@/lib/session';

/** Everything we hold about the member, as one JSON file. Other people's messages are not included. */
export const GET = route(async () => {
  const user = await requireUser();
  await limit('sensitive', user.id);
  const where = { userId: user.id };
  const [checkIns, restores, toolkit, messages, alerts, badges, reactions, reports, blocks] = await Promise.all([
    prisma.checkIn.findMany({ where, orderBy: { date: 'asc' } }),
    prisma.streakRestore.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.crisisToolkitItem.findMany({ where, orderBy: { orderPosition: 'asc' } }),
    prisma.podMessage.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.crisisAlert.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.achievement.findMany({ where, orderBy: { earnedAt: 'asc' } }),
    prisma.messageReaction.findMany({ where, orderBy: { createdAt: 'asc' } }),
    prisma.messageReport.findMany({ where: { reportedBy: user.id }, orderBy: { createdAt: 'asc' } }),
    prisma.userBlock.count({ where: { blockerId: user.id } }),
  ]);
  const data = {
    exportedAt: new Date().toISOString(),
    account: {
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      timezone: user.timezone,
      availabilityHours: user.availabilityHours,
      goalType: user.goalType,
      goalCategory: user.goalCategory,
      goalDescription: user.goalDescription,
      awayNote: user.availabilityMessage,
      avatarUrl: user.avatarUrl,
      remindersEnabled: user.remindersEnabled,
      reminderHour: user.reminderHour,
      createdAt: user.createdAt,
      // Only filled in on accounts from version 1
      fullName: user.fullName !== user.displayName ? user.fullName : undefined,
      gender: user.gender ?? undefined,
    },
    checkIns: checkIns.map((c) => ({
      day: dateToDay(c.date),
      onTrack: c.stayedOnTrack,
      restored: c.restored,
      mood: c.mood,
      note: c.note,
    })),
    restores: restores.map((r) => ({ day: dateToDay(r.restoredDate), usedAt: r.createdAt })),
    toolkit: toolkit.map((t) => ({ title: t.title, description: t.description })),
    messages: messages.map((m) => ({ sentAt: m.createdAt, text: m.messageText, imageUrl: m.imageUrl, deleted: m.isDeleted })),
    supportRequests: alerts.map((a) => ({ sentAt: a.createdAt, message: a.message, resolvedAt: a.resolvedAt })),
    badges: badges.map((b) => ({ badge: b.badgeType, earnedAt: b.earnedAt })),
    reactions: reactions.map((r) => ({ emoji: r.emoji, at: r.createdAt })),
    reports: reports.map((r) => ({ reason: r.reason, at: r.createdAt, status: r.status })),
    peopleBlocked: blocks,
  };
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="podlink-export-${data.exportedAt.slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
});
