import type { Metadata } from 'next';
import { Restore } from '@/components/app/CheckIn';
import { Heatmap } from '@/components/app/Heatmap';
import { PageTitle } from '@/components/app/Shell';
import { Card } from '@/components/ui/card';
import { BADGES } from '@/lib/badges';
import { progressFor } from '@/lib/check-ins';
import { pageUser } from '@/lib/page-user';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Progress' };

export default async function ProgressPage() {
  const progress = await progressFor(await pageUser(), 140);
  const earned = new Set<string>(progress.badges.map((b) => b.type));
  const facts = [
    [progress.streak, 'days in a row'],
    [progress.longest, 'longest streak'],
    [progress.totalOnTrack, 'days on track in all'],
  ];
  return (
    <>
      <PageTitle note="Only you can see this page.">Your progress</PageTitle>
      <div className="grid gap-4">
        <dl className="grid grid-cols-3 gap-2 text-center sm:text-left">
          {facts.map(([value, name]) => (
            <div key={name} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-ink-soft sm:text-base">{name}</dt>
              <dd className="font-display text-4xl font-bold tabular-nums sm:text-5xl">{value}</dd>
            </div>
          ))}
        </dl>
        <Restore progress={progress} />
        <Card>
          <h2 className="mb-4 text-xl font-bold">Your days</h2>
          <Heatmap progress={progress} />
        </Card>
        <Card>
          <h2 className="mb-4 text-xl font-bold">Badges</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {BADGES.map((b) => (
              <li key={b.type} className="flex items-center gap-3">
                <span aria-hidden className={cn('grid size-12 shrink-0 place-items-center rounded-2xl bg-sunken text-2xl', !earned.has(b.type) && 'opacity-45 grayscale')}>
                  {b.emoji}
                </span>
                <span>
                  <strong className="block">
                    {b.name} {earned.has(b.type) && <span className="text-sm font-semibold text-good">Earned</span>}
                  </strong>
                  <span className="text-ink-soft">{b.how}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
