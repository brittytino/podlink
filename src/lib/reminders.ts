import { dayToDate, localDay, localHour } from './calendar';
import { sendReminderEmail } from './email';
import { prisma } from './prisma';
import { sendPush } from './push';

/**
 * Nudges members who asked for it, once a day, after the hour they chose, and only if they have not
 * checked in. Push if they turned it on, email otherwise.
 */
export async function sendReminders(now = new Date()): Promise<number> {
  const members = await prisma.user.findMany({
    where: { remindersEnabled: true, suspendedAt: null, isAI: false, onboardingComplete: true },
    select: { id: true, email: true, emailVerified: true, timezone: true, reminderHour: true, lastRemindedOn: true },
  });
  let sent = 0;
  for (const member of members) {
    const today = dayToDate(localDay(now, member.timezone));
    if (localHour(now, member.timezone) < member.reminderHour) continue;
    if (member.lastRemindedOn && member.lastRemindedOn >= today) continue;
    if (await prisma.checkIn.findUnique({ where: { userId_date: { userId: member.id, date: today } } })) continue;
    // Claimed first, so two jobs running at once can't both send it
    const { count } = await prisma.user.updateMany({
      where: { id: member.id, OR: [{ lastRemindedOn: null }, { lastRemindedOn: { lt: today } }] },
      data: { lastRemindedOn: today },
    });
    if (count === 0) continue;
    const reached = await sendPush([member.id], {
      title: 'Your check-in is waiting',
      body: 'It takes a few seconds.',
      path: '/dashboard',
      tag: 'reminder',
    });
    if (reached.size > 0 || (member.emailVerified && (await sendReminderEmail(member.email)))) sent += 1;
  }
  return sent;
}
