'use client';

import { useEffect, useState } from 'react';
import { Button } from './ui/button';

const STEPS = ['Breathe in', 'Hold', 'Breathe out', 'Hold'];

/** Four counts in, hold, out, hold. Works with no connection. */
export function Breathing() {
  const [count, setCount] = useState<number | null>(null);
  const running = count !== null;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setCount((c) => (c === null ? null : c + 1)), 1000);
    return () => clearInterval(timer);
  }, [running]);
  const step = running ? Math.floor(count / 4) % 4 : 0;
  const large = running && (step === 0 || step === 1);
  return (
    <div className="flex items-center gap-6">
      <div className="grid size-32 shrink-0 place-items-center" aria-hidden>
        <div
          className="grid size-28 place-items-center rounded-full bg-good-soft font-display text-3xl font-bold text-good transition-transform duration-[4000ms] ease-in-out"
          style={{ transform: `scale(${large ? 1.12 : 0.65})` }}
        >
          {running ? 4 - (count % 4) : ''}
        </div>
      </div>
      <div>
        <h3 className="text-xl font-bold">
          <span aria-live="polite">{running ? STEPS[step] : 'Breathe for a minute'}</span>
        </h3>
        <p className="mt-1 text-ink-soft">Four counts each: in, hold, out, hold. Stop if you feel dizzy.</p>
        <Button variant="soft" size="sm" className="mt-3" onClick={() => setCount(running ? null : 0)}>
          {running ? 'Stop' : 'Start'}
        </Button>
      </div>
    </div>
  );
}
