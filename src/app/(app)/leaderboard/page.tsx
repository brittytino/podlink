import type { Metadata } from 'next';
import { PageTitle } from '@/components/app/Shell';
import { leaderboard } from '@/lib/leaderboard';
import { pageUser } from '@/lib/page-user';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Leaderboard' };

export default async function LeaderboardPage() {
  const pods = await leaderboard((await pageUser()).podId);
  return (
    <>
      <PageTitle note="Matched pods by average streak. Private pods and members are never listed.">Leaderboard</PageTitle>
      {pods.length === 0 ? (
        <p className="rounded-3xl border bg-card p-8 text-center text-ink-soft">No pods with a streak yet. Two people checking in is all it takes.</p>
      ) : (
        <ol className="overflow-hidden rounded-3xl border bg-card">
          {pods.map((p, i) => (
            <li key={p.id} className={cn('flex items-center gap-4 border-b px-5 py-3.5 last:border-0', p.isMine && 'bg-good-soft')}>
              <span className="w-7 font-display text-xl font-bold text-ink-soft tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate">
                  {p.name} {p.isMine && '(your pod)'}
                </strong>
                <span className="text-sm text-ink-soft">
                  {[`${p.members} members`, p.goal].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="text-right">
                <strong className="block font-display text-xl tabular-nums">{p.average}</strong>
                <span className="text-sm text-ink-soft">days each</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
