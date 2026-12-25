import Link from 'next/link';
import { buttonStyles } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-content-center gap-4 px-5 text-center">
      <h1 className="text-4xl font-bold">This page isn’t here</h1>
      <p className="text-ink-soft">The link may be old, or typed wrong.</p>
      <Link href="/" className={buttonStyles({ className: 'justify-self-center' })}>
        Go home
      </Link>
    </main>
  );
}
