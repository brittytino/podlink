'use client';

import Link from 'next/link';
import { Button, buttonStyles } from '@/components/ui/button';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="grid min-h-dvh place-content-center gap-4 px-5 text-center">
      <h1 className="text-4xl font-bold">Something went wrong</h1>
      <p className="text-ink-soft">What you’ve saved is safe. Try again in a moment.</p>
      <div className="flex justify-center gap-2">
        <Button onClick={reset}>Try again</Button>
        <Link href="/crisis" className={buttonStyles({ variant: 'outline' })}>
          Crisis lines
        </Link>
      </div>
    </main>
  );
}
