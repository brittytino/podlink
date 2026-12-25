'use client';

import { useMemo } from 'react';
import { goalsFor, type GoalType } from '@/lib/goals';
import { cn } from '@/lib/utils';
import { Field, Input, Select, Textarea } from '../ui/field';

export interface GoalValue {
  goalType: GoalType;
  goalCategory: string;
  goalDescription: string;
}

export function GoalFields({ value, onChange }: { value: GoalValue; onChange: (v: GoalValue) => void }) {
  return (
    <div className="grid gap-4">
      <fieldset>
        <legend className="mb-1.5 font-semibold">I want to</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['QUIT_HABIT', 'BUILD_HABIT'] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={value.goalType === type}
              onClick={() => onChange({ ...value, goalType: type, goalCategory: '' })}
              className="rounded-2xl border bg-card px-4 py-3 font-semibold hover:bg-sunken aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
            >
              {type === 'QUIT_HABIT' ? 'Stop or cut down' : 'Build a habit'}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 font-semibold">{value.goalType === 'QUIT_HABIT' ? 'What are you stopping?' : 'What are you building?'}</legend>
        <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto p-1">
          {goalsFor(value.goalType).map((g) => (
            <button
              key={g.id}
              type="button"
              title={g.hint}
              aria-pressed={value.goalCategory === g.id}
              onClick={() => onChange({ ...value, goalCategory: g.id })}
              className={cn('rounded-full border bg-card px-4 py-2 font-medium hover:bg-sunken', 'aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper')}
            >
              {g.label}
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="Why it matters to you (optional)" hint="Only you, and the AI companion if you use it, can see this.">
        {(p) => <Textarea {...p} maxLength={280} value={value.goalDescription} onChange={(e) => onChange({ ...value, goalDescription: e.target.value })} />}
      </Field>
    </div>
  );
}

export interface TimeValue {
  timezone: string;
  start: string;
  end: string;
}

export function TimeFields({ value, onChange }: { value: TimeValue; onChange: (v: TimeValue) => void }) {
  const zones = useMemo(() => [...new Set([value.timezone, 'UTC', ...Intl.supportedValuesOf('timeZone')])].sort(), [value.timezone]);
  return (
    <div className="grid gap-4">
      <Field label="Time zone" hint="Decides when your day starts and ends.">
        {(p) => (
          <Select {...p} value={value.timezone} onChange={(e) => onChange({ ...value, timezone: e.target.value })} suppressHydrationWarning>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll('_', ' ')}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Usually around from">
          {(p) => <Input {...p} type="time" required value={value.start} onChange={(e) => onChange({ ...value, start: e.target.value })} />}
        </Field>
        <Field label="until">
          {(p) => <Input {...p} type="time" required value={value.end} onChange={(e) => onChange({ ...value, end: e.target.value })} />}
        </Field>
      </div>
    </div>
  );
}
