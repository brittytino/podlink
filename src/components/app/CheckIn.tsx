'use client';

import { Check, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { badgeFor, MOODS } from '@/lib/badges';
import type { Progress } from '@/lib/check-ins';
import { api } from '@/lib/client';
import { cn, plural } from '@/lib/utils';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Field, Textarea } from '../ui/field';
import { useAction } from './useAction';

interface Result {
  streak: number;
  badges: string[];
  podComplete: boolean;
}

export function CheckIn({ progress }: { progress: Progress }) {
  const saved = progress.checkedInToday;
  const today = progress.days.find((d) => d.day === progress.today);
  const [editing, setEditing] = useState(false);
  const [mood, setMood] = useState<number | null>(today?.mood ?? null);
  const [note, setNote] = useState(today?.note ?? '');
  const { busy, run } = useAction();

  const send = (onTrack: boolean) =>
    run(async () => {
      const result = await api<Result>('/api/check-ins', { method: 'POST', body: { onTrack, mood, note } });
      setEditing(false);
      toast.success(onTrack ? `Checked in. ${plural(result.streak, 'day')} in a row.` : 'Checked in. Thank you for being honest.');
      for (const type of result.badges) {
        const badge = badgeFor(type);
        if (badge) toast(`${badge.emoji} New badge: ${badge.name}`);
      }
      if (result.podComplete) toast('⭕ Everyone in your pod is on track today.');
    });

  if (saved !== null && !editing) {
    return (
      <Card className={saved ? 'border-transparent bg-good-soft' : undefined}>
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Check className="size-6 text-good" aria-hidden /> You’re checked in
        </h2>
        <p className="mt-2">
          {saved
            ? 'On track today. Come back tomorrow.'
            : 'You slipped today, and you showed up anyway. One day doesn’t undo the others. Tomorrow is a fresh start.'}
        </p>
        <Button variant="ghost" size="sm" className="mt-3 -ml-4" onClick={() => setEditing(true)}>
          Change today’s answer
        </Button>
      </Card>
    );
  }
  return (
    <Card>
      <h2 className="text-2xl font-bold">How did today go?</h2>
      <fieldset className="mt-4">
        <legend className="font-semibold">
          Mood <span className="font-normal text-ink-soft">(optional)</span>
        </legend>
        <div className="mt-2 flex gap-2">
          {MOODS.map((m) => (
            <button
              key={m.value}
              type="button"
              aria-pressed={mood === m.value}
              onClick={() => setMood(mood === m.value ? null : m.value)}
              className={cn(
                'grid flex-1 justify-items-center rounded-2xl border py-2 text-xs font-medium sm:flex-none sm:px-4',
                mood === m.value ? 'border-ink bg-sunken' : 'hover:bg-sunken',
              )}
            >
              <span className="text-2xl" aria-hidden>
                {m.emoji}
              </span>
              {m.label}
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Note to yourself (optional)" hint="Only you can see your mood and notes." className="mt-4">
        {(p) => <Textarea {...p} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <Button variant="good" size="lg" disabled={busy} onClick={() => send(true)}>
          I stayed on track
        </Button>
        <Button variant="outline" size="lg" disabled={busy} onClick={() => send(false)}>
          I slipped
        </Button>
      </div>
    </Card>
  );
}

export function Restore({ progress }: { progress: Progress }) {
  const { busy, run } = useAction();
  const option = progress.restoreOptions.find((o) => o.streakAfter > progress.streak);
  if (!option) return null;
  const label = new Date(`${option.day}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'long', timeZone: 'UTC' });
  return (
    <Card className="bg-alert-soft">
      <h2 className="text-lg font-bold">Want {label} back?</h2>
      <p className="mt-1">
        A restore covers that day and brings your streak to {plural(option.streakAfter, 'day')}. You have {progress.restoresLeft} left
        this month.
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        busy={busy}
        onClick={() => run(() => api('/api/check-ins/restore', { method: 'POST', body: { day: option.day } }), 'Day restored.')}
      >
        <RotateCcw aria-hidden /> Use a restore
      </Button>
    </Card>
  );
}
