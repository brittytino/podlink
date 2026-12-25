import type { Prisma } from '@prisma/client';
import { dateToDay, localDay } from './calendar';
import { memberStreak } from './check-ins';
import { goalLabel } from './goals';

/**
 * What other members may see. Built field by field: real names, usernames, emails, time zones and
 * private notes never belong here.
 */
export const authorSelect = {
  id: true,
  displayName: true,
  avatarUrl: true,
  isAI: true,
} satisfies Prisma.UserSelect;

export type AuthorRow = Prisma.UserGetPayload<{ select: typeof authorSelect }>;

/** Only pictures members chose to upload. Version 1 also copied Google photos, which show real faces. */
export const safeAvatar = (url: string | null) =>
  url && (url.startsWith('/api/uploads/') || url.startsWith('https://res.cloudinary.com/')) ? url : null;

export const toAuthor = (user: AuthorRow) => ({
  id: user.id,
  name: user.displayName || 'Member',
  avatarUrl: safeAvatar(user.avatarUrl),
  isAI: user.isAI,
});

export type Author = ReturnType<typeof toAuthor>;

export const memberSelect = {
  ...authorSelect,
  timezone: true,
  currentStreak: true,
  lastSuccessfulDay: true,
  goalCategory: true,
  checkIns: { orderBy: { date: 'desc' }, take: 1, select: { date: true } },
} satisfies Prisma.UserSelect;

export type MemberRow = Prisma.UserGetPayload<{ select: typeof memberSelect }>;

export function toMember(user: MemberRow, now = new Date()) {
  const latest = user.checkIns[0];
  const checkedIn = Boolean(latest && dateToDay(latest.date) === localDay(now, user.timezone));
  return {
    ...toAuthor(user),
    streak: memberStreak(user, now),
    goal: goalLabel(user.goalCategory),
    /** Whether they have checked in, not what they said. Moods and notes are never sent to the pod. */
    checkedInToday: checkedIn,
  };
}

export type Member = ReturnType<typeof toMember>;

export const messageSelect = {
  id: true,
  messageText: true,
  imageUrl: true,
  isCrisisResponse: true,
  isAutoReply: true,
  isDeleted: true,
  alertId: true,
  createdAt: true,
  user: { select: authorSelect },
  reactions: { select: { emoji: true, userId: true }, orderBy: { createdAt: 'asc' } },
} satisfies Prisma.PodMessageSelect;

export type MessageRow = Prisma.PodMessageGetPayload<{ select: typeof messageSelect }>;

export interface Reaction {
  emoji: string;
  userIds: string[];
}

export function groupReactions(rows: { emoji: string; userId: string }[]): Reaction[] {
  const groups = new Map<string, string[]>();
  for (const { emoji, userId } of rows) groups.set(emoji, [...(groups.get(emoji) ?? []), userId]);
  return [...groups].map(([emoji, userIds]) => ({ emoji, userIds }));
}

export const toMessage = (row: MessageRow) => ({
  id: row.id,
  text: row.isDeleted ? '' : row.messageText,
  imageUrl: row.isDeleted ? null : row.imageUrl,
  supportReply: row.isCrisisResponse,
  autoReply: row.isAutoReply,
  deleted: row.isDeleted,
  alertId: row.alertId,
  createdAt: row.createdAt.toISOString(),
  author: toAuthor(row.user),
  reactions: row.isDeleted ? [] : groupReactions(row.reactions),
});

export type Message = ReturnType<typeof toMessage>;

export const alertSelect = {
  id: true,
  message: true,
  status: true,
  createdAt: true,
  user: { select: authorSelect },
} satisfies Prisma.CrisisAlertSelect;

export const toAlert = (row: Prisma.CrisisAlertGetPayload<{ select: typeof alertSelect }>) => ({
  id: row.id,
  message: row.message,
  active: row.status === 'ACTIVE',
  createdAt: row.createdAt.toISOString(),
  author: toAuthor(row.user),
});

export type SupportAlert = ReturnType<typeof toAlert>;
