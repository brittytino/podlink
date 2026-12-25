import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LiftSuspension, ReportActions } from '@/components/app/AdminActions';
import { PageTitle } from '@/components/app/Shell';
import { pageUser } from '@/lib/page-user';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = { title: 'Moderation' };

const when = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

/** Moderators see reported messages and nothing else from a chat. */
export default async function AdminPage() {
  if ((await pageUser()).role !== 'ADMIN') notFound();
  const [reports, suspended] = await Promise.all([
    prisma.messageReport.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      take: 50,
      select: {
        id: true,
        reason: true,
        createdAt: true,
        message: { select: { messageText: true, imageUrl: true, user: { select: { displayName: true } } } },
      },
    }),
    prisma.user.findMany({ where: { suspendedAt: { not: null } }, select: { id: true, displayName: true, suspendedAt: true }, take: 100 }),
  ]);
  return (
    <>
      <PageTitle note="Oldest first.">Moderation</PageTitle>
      <h2 className="mb-3 text-xl font-bold">Reported messages</h2>
      {reports.length === 0 && <p className="text-ink-soft">Nothing waiting.</p>}
      <ul className="grid gap-3">
        {reports.map((r) => (
          <li key={r.id} className="rounded-3xl border bg-card p-5">
            <p className="text-sm text-ink-soft">
              {r.message.user.displayName} · reported {when(r.createdAt)}
            </p>
            <blockquote className="mt-2 break-words whitespace-pre-wrap">{r.message.messageText || '(no text)'}</blockquote>
            {r.message.imageUrl && <p className="mt-1 text-sm">Has a picture attached.</p>}
            {r.reason && <p className="mt-2 text-sm">Reason given: {r.reason}</p>}
            <ReportActions id={r.id} />
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-3 text-xl font-bold">Suspended accounts</h2>
      {suspended.length === 0 && <p className="text-ink-soft">None.</p>}
      <ul className="grid gap-2">
        {suspended.map((u) => (
          <li key={u.id} className="flex items-center justify-between gap-3">
            <span>
              {u.displayName} <span className="text-sm text-ink-soft">since {when(u.suspendedAt!)}</span>
            </span>
            <LiftSuspension id={u.id} />
          </li>
        ))}
      </ul>
    </>
  );
}
