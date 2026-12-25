'use client';

import { Bot, KeyRound, Lock, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Field, Input } from '../ui/field';
import { useAction } from './useAction';

export const INVITE_KEY = 'podlink:invite';

export function JoinPod({ companionAvailable }: { companionAvailable: boolean }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const { busy, run } = useAction();
  const router = useRouter();

  useEffect(() => {
    // An invite link opened before signing up
    const saved = localStorage.getItem(INVITE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows this
    if (saved) setCode(saved);
  }, []);

  const join = async (body: object) => {
    if (await run(() => api('/api/pod/join', { method: 'POST', body }))) {
      localStorage.removeItem(INVITE_KEY);
      router.push('/pod');
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="flex flex-col md:row-span-2">
        <Users className="size-8 text-brand" aria-hidden />
        <h2 className="mt-3 text-2xl font-bold">Match me with people</h2>
        <p className="mt-2 flex-1 text-ink-soft">
          Up to five people with a similar goal who are awake when you are. Everyone uses a made-up name. If nobody fits yet, you’ll be
          first in a new pod and others will join you.
        </p>
        <Button size="lg" className="mt-5" disabled={busy} onClick={() => join({ how: 'match' })}>
          Find my pod
        </Button>
      </Card>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            join({ how: 'code', code });
          }}
        >
          <Field label="I have an invite code">
            {(p) => <Input {...p} value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" required />}
          </Field>
          <Button type="submit" variant="outline" className="mt-3" disabled={busy}>
            <KeyRound aria-hidden /> Join
          </Button>
        </form>
      </Card>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            join({ how: 'create', name });
          }}
        >
          <Field label="Start a private pod" hint="For friends, family or a class. You get a link to share.">
            {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="Pod name" maxLength={40} required />}
          </Field>
          <Button type="submit" variant="outline" className="mt-3" disabled={busy}>
            <Lock aria-hidden /> Create
          </Button>
        </form>
      </Card>
      {companionAvailable && (
        <Card className="md:col-span-2 sm:flex sm:items-center sm:gap-6">
          <div className="flex-1">
            <h2 className="text-lg font-bold">Not ready for people?</h2>
            <p className="mt-1 text-ink-soft">Start with Sage, an AI companion. It’s always clearly an AI, and you can switch to a real pod whenever you like.</p>
          </div>
          <Button variant="soft" className="mt-3 sm:mt-0" disabled={busy} onClick={() => join({ how: 'companion' })}>
            <Bot aria-hidden /> Talk to Sage
          </Button>
        </Card>
      )}
    </div>
  );
}
