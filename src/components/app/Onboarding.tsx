'use client';

import { Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, messageOf } from '@/lib/client';
import { Avatar } from '../Avatar';
import { Logo } from '../Logo';
import { Button } from '../ui/button';
import { Field, FormError, Input } from '../ui/field';
import { JoinPod } from './JoinPod';
import { GoalFields, TimeFields, type GoalValue, type TimeValue } from './ProfileFields';

const TITLES = ['Pick a name', 'What are you working on?', 'When are you around?', 'Choose your pod'];

interface Props {
  userId: string;
  names: string[];
  timezone: string;
  companionAvailable: boolean;
}

export function Onboarding({ userId, names, timezone, companionAvailable }: Props) {
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  const [name, setName] = useState(names[0]);
  const [goal, setGoal] = useState<GoalValue>({ goalType: 'QUIT_HABIT', goalCategory: '', goalDescription: '' });
  const [time, setTime] = useState<TimeValue>({ timezone, start: '08:00', end: '22:00' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows this
    setTime((t) => ({ ...t, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || t.timezone }));
  }, []);

  async function next(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (step === 1 && !goal.goalCategory) return setError('Pick the one that fits best. You can change it later.');
    if (step < 2) return setStep(step + 1);
    setBusy(true);
    try {
      await api('/api/onboarding', {
        method: 'POST',
        body: { displayName: name, timezone: time.timezone, availability: { start: time.start, end: time.end }, goal },
      });
      setStep(3);
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-8 sm:py-14">
      <Logo />
      <p className="mt-8 text-ink-soft">Step {step + 1} of 4</p>
      <h1 className="mt-1 mb-6 text-3xl font-bold sm:text-4xl">{TITLES[step]}</h1>
      {step === 3 ? (
        <JoinPod companionAvailable={companionAvailable} />
      ) : (
        <form onSubmit={next} className="grid gap-6">
          {step === 0 && (
            <div className="flex items-end gap-4">
              <Avatar id={userId} name={name} className="size-20" />
              <Field label="Name your pod will see" hint="Please don’t use your real name." className="flex-1">
                {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={30} required />}
              </Field>
              <Button
                variant="outline"
                size="icon"
                className="mb-7"
                aria-label="Suggest another name"
                onClick={() => {
                  setIndex(index + 1);
                  setName(names[(index + 1) % names.length]);
                }}
              >
                <Shuffle aria-hidden />
              </Button>
            </div>
          )}
          {step === 1 && <GoalFields value={goal} onChange={setGoal} />}
          {step === 2 && <TimeFields value={time} onChange={setTime} />}
          <p className="rounded-2xl bg-sunken p-4 text-sm">
            Your pod sees your name, goal, streak and whether you’ve checked in today. It never sees your email, time zone, mood or notes.
          </p>
          <FormError>{error}</FormError>
          <div className="flex justify-between">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" size="lg" busy={busy}>
              Continue
            </Button>
          </div>
        </form>
      )}
    </main>
  );
}
