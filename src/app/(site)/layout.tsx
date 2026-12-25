import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { buttonStyles } from '@/components/ui/button';
import { REPO } from '@/lib/site';

const FOOTER = [
  ['How it works', '/features'],
  ['FAQ', '/faq'],
  ['About', '/about'],
  ['Run your own', '/docs'],
  ['Community', '/community'],
  ['Contact', '/contact'],
  ['Security', '/security'],
  ['Privacy', '/privacy'],
  ['Terms', '/terms'],
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <Link href="/" aria-label="PodLink home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Link href="/features" className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'hidden md:inline-flex' })}>
            How it works
          </Link>
          <a href={REPO} className={buttonStyles({ variant: 'ghost', size: 'sm', className: 'hidden md:inline-flex' })}>
            GitHub
          </a>
          <Link href="/crisis" className={buttonStyles({ variant: 'danger', size: 'sm' })}>
            Crisis lines
          </Link>
          <Link href="/login" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
            Sign in
          </Link>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="mt-24 border-t">
        <div className="mx-auto max-w-6xl px-5 py-10">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER.map(([name, href]) => (
              <li key={href}>
                <Link href={href} className="font-medium hover:underline">
                  {name}
                </Link>
              </li>
            ))}
            <li>
              <a href={REPO} className="font-medium hover:underline">
                GitHub
              </a>
            </li>
          </ul>
          <p className="mt-6 max-w-2xl text-sm text-ink-soft">
            PodLink is peer support, not medical care or an emergency service. Created and maintained by Tino Britty J. Open source under the MIT license.
          </p>
        </div>
      </footer>
    </>
  );
}
