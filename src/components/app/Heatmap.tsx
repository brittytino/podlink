'use client';

import { useState } from 'react';
import { MOODS } from '@/lib/badges';
import { addDays, dayToDate, lastDays } from '@/lib/calendar';
import type { Progress } from '@/lib/check-ins';
import { cn } from '@/lib/utils';

const WEEKS = 18;
const label = (day: string) =>
  dayToDate(day).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** One square per day, one column per week. Pick a square to read that day. */
export function Heatmap({ progress }: { progress: Progress }) {
  const [selected, setSelected] = useState(progress.today);
  const byDay = new Map(progress.days.map((d) => [d.day, d]));
  const end = addDays(progress.today, 6 - dayToDate(progress.today).getUTCDay());
  const day = byDay.get(selected);
  const mood = MOODS.find((m) => m.value === day?.mood);
  const status = (d: string) => {
    const r = byDay.get(d);
    return !r ? 'no check-in' : r.restored ? 'restored' : r.onTrack ? 'on track' : 'slipped';
  };
  return (
    <div>
      <div className="grid auto-cols-fr grid-flow-col grid-rows-7 gap-1 sm:gap-1.5">
        {lastDays(end, WEEKS * 7).map((d) => {
          const state = status(d);
          const future = d > progress.today;
          return (
            <button
              key={d}
              type="button"
              disabled={future}
              aria-pressed={selected === d}
              aria-label={`${label(d)}: ${state}`}
              title={`${label(d)}: ${state}`}
              onClick={() => setSelected(d)}
              className={cn(
                'aspect-square w-full max-w-7 rounded-[30%]',
                future ? 'invisible' : 'bg-sunken',
                state === 'on track' && 'bg-good-bright',
                state === 'restored' && 'border-3 border-good-bright',
                state === 'slipped' && 'bg-brand-bright',
                selected === d && 'outline-2 outline-offset-1 outline-ink',
              )}
            />
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
        {[
          ['bg-good-bright', 'On track'],
          ['border-3 border-good-bright', 'Restored'],
          ['bg-brand-bright', 'Slipped'],
          ['bg-sunken border', 'No check-in'],
        ].map(([style, name]) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className={cn('size-3.5 rounded-[30%]', style)} /> {name}
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="mt-4 rounded-2xl bg-sunken p-4">
        <p className="font-semibold">
          {label(selected)}: {status(selected)}
        </p>
        {mood && (
          <p>
            {mood.emoji} {mood.label}
          </p>
        )}
        {day?.note && <p className="mt-1 whitespace-pre-wrap">{day.note}</p>}
      </div>
    </div>
  );
}
