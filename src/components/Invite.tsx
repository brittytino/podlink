'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { INVITE_KEY } from './app/JoinPod';
import { Logo } from './Logo';
import { Button } from './ui/button';
import { api } from '@/lib/client';
import { useAction } from './app/useAction';
import { useRouter } from 'next/navigation';

export function Invite({ code, signedIn }: { code: string; signedIn: boolean }) {
  const { busy, run } = useAction();
  const router = useRouter();
  // Kept so the code is filled in after signing up, even if that takes a trip to the inbox
  useEffect(() => localStorage.setItem(INVITE_KEY, code), [code]);
  return (
    <main id="main" className="mx-auto grid min-h-dvh max-w-md content-center gap-5 px-5 py-10">
      <Logo />
      <h1 className="text-4xl font-bold">You’re invited to a private pod</h1>
      <p className="text-lg">
        A pod is a small group that checks in every day and helps each other change a habit. You choose the name they see.
      </p>
      {signedIn ? (
        <>
          <Button
            size="lg"
            busy={busy}
            onClick={async () => {
              if (await run(() => api('/api/pod/join', { method: 'POST', body: { how: 'code', code } }))) {
                localStorage.removeItem(INVITE_KEY);
                router.push('/pod');
              }
            }}
          >
            Join the pod
          </Button>
          <p className="text-ink-soft">If you’re in a pod already, this moves you out of it.</p>
        </>
      ) : (
        <>
          <Button asChild size="lg">
            <Link href="/register">Create an account</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={`/login?next=/join/${code}`}>I have an account</Link>
          </Button>
        </>
      )}
    </main>
  );
}
