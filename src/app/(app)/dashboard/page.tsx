import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckIn, Restore } from '@/components/app/CheckIn';
import { JoinPod } from '@/components/app/JoinPod';
import { LiveRefresh } from '@/components/app/Live';
import { PageTitle } from '@/components/app/Shell';
import { AskForSupport } from '@/components/app/Support';
import { PodRing } from '@/components/PodRing';
import { Card } from '@/components/ui/card';
import { aiConfigured } from '@/lib/ai';
import { progressFor } from '@/lib/check-ins';
import { goalLabel } from '@/lib/goals';
import { pageUser } from '@/lib/page-user';
import { podFor } from '@/lib/pod-view';
import { prisma } from '@/lib/prisma';
import { plural } from '@/lib/utils';

export const metadata: Metadata = { title: 'Today' };

export default async function TodayPage() {
  const user = await pageUser();
  const [progress, pod, toolkit] = await Promise.all([
    progressFor(user, 7),
    user.podId ? podFor({ id: user.id, podId: user.podId }) : null,
    prisma.crisisToolkitItem.findMany({ where: { userId: user.id }, orderBy: { orderPosition: 'asc' }, take: 3 }),
  ]);
  const people = pod?.members.filter((m) => !m.isAI) ?? [];
  const done = people.filter((m) => m.checkedInToday).length;

  return (
    <>
      <LiveRefresh />
      <PageTitle note={goalLabel(user.goalCategory)}>Hello, {user.displayName}</PageTitle>
      <div className="grid items-start gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="grid gap-4">
          <CheckIn key={`${progress.today}-${progress.checkedInToday}`} progress={progress} />
          <Restore progress={progress} />
          <Card className="flex items-center justify-between gap-4">
            <p>
              <span className="block font-display text-5xl font-bold tabular-nums">{progress.streak}</span>
              {progress.streak === 1 ? 'day' : 'days'} in a row
            </p>
            <p className="text-right text-ink-soft">
              Best: {plural(progress.longest, 'day')}
              <br />
              <Link href="/progress" className="font-semibold text-brand underline underline-offset-4">
                See your progress
              </Link>
            </p>
          </Card>
        </div>
        <div className="grid gap-4">
          {pod && (
            <Card>
              <Link href="/pod" className="block rounded-2xl">
                <PodRing members={pod.members} openSeats={pod.kind === 'matched' ? Math.max(0, 3 - people.length) : 0} className="mx-auto max-w-72">
                  <strong className="font-display text-3xl tabular-nums">
                    {done}/{people.length}
                  </strong>
                  <span className="text-sm text-ink-soft">checked in</span>
                </PodRing>
                <span className="mt-2 block text-center font-display text-xl font-bold">{pod.name}</span>
              </Link>
              {people.length === 1 && pod.kind !== 'companion' && (
                <p className="mt-1 text-center text-ink-soft">
                  {pod.kind === 'private' ? 'Share your invite link from the Pod page.' : 'You’re the first one here. Others with a similar goal will join you.'}
                </p>
              )}
              <AskForSupport className="mt-4 w-full" />
            </Card>
          )}
          <Card>
            <h2 className="text-lg font-bold">When it gets hard</h2>
            {toolkit.length > 0 ? (
              <ul className="mt-2 grid gap-2">
                {toolkit.map((t) => (
                  <li key={t.id}>
                    <strong>{t.title}</strong>
                    {t.description && <span className="block text-ink-soft">{t.description}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-ink-soft">Write down what helps you, while things are calm.</p>
            )}
            <Link href="/toolkit" className="mt-3 inline-block font-semibold text-brand underline underline-offset-4">
              Open your toolkit
            </Link>
          </Card>
        </div>
      </div>
      {!pod && (
        <section className="mt-10">
          <h2 className="mb-4 text-2xl font-bold">Choose your pod</h2>
          <JoinPod companionAvailable={aiConfigured()} />
        </section>
      )}
    </>
  );
}
