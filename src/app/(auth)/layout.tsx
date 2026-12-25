import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

export const metadata: Metadata = { robots: { index: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <Link href="/" className="self-start">
        <Logo />
      </Link>
      <main id="main" className="my-auto py-10">
        {children}
      </main>
      <p className="text-center text-sm text-ink-soft">
        In crisis?{' '}
        <Link href="/crisis" className="font-semibold text-brand underline underline-offset-4">
          Talk to someone now
        </Link>
        . No account needed.
      </p>
    </div>
  );
}
