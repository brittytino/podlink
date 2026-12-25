'use client';

import { ChartNoAxesColumn, HeartHandshake, LifeBuoy, MessageCircle, Settings, ShieldCheck, Sun, Trophy } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api } from '@/lib/client';
import { cn, plural } from '@/lib/utils';
import { Logo } from '../Logo';
import { buttonStyles } from '../ui/button';
import { useFallbackPolling, useLiveEvent } from './Live';

const MAIN = [
  { href: '/dashboard', label: 'Today', icon: Sun },
  { href: '/pod', label: 'Pod', icon: MessageCircle },
  { href: '/progress', label: 'Progress', icon: ChartNoAxesColumn },
  { href: '/toolkit', label: 'Toolkit', icon: HeartHandshake },
  { href: '/settings', label: 'Settings', icon: Settings },
];

interface Badges {
  unread: number;
  alerts: number;
}

function usePodBadges(userId: string, initial: Badges) {
  const [badges, setBadges] = useState(initial);
  const inPod = usePathname() === '/pod';
  const refresh = useCallback(() => {
    api<Badges>('/api/notifications').then(setBadges, () => {});
  }, []);
  useLiveEvent('message:new', (m) => {
    if (!inPod && m.author.id !== userId) refresh();
  });
  useLiveEvent('alert:new', refresh);
  useLiveEvent('alert:resolved', refresh);
  useLiveEvent('pod:changed', refresh);
  useFallbackPolling(refresh, 30_000);
  useEffect(() => refresh(), [inPod, refresh]);
  return inPod ? { ...badges, unread: 0 } : badges;
}

interface Props {
  userId: string;
  isAdmin: boolean;
  badges: Badges;
  children: ReactNode;
}

export function Shell({ userId, isAdmin, badges: initial, children }: Props) {
  const path = usePathname();
  const badges = usePodBadges(userId, initial);
  const extra = [
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    ...(isAdmin ? [{ href: '/admin', label: 'Moderation', icon: ShieldCheck }] : []),
  ];

  const podNote = [
    badges.alerts > 0 && plural(badges.alerts, 'request for support', 'requests for support'),
    badges.unread > 0 && plural(badges.unread, 'unread message'),
  ]
    .filter(Boolean)
    .join(', ');

  const badge = (href: string) =>
    href === '/pod' && podNote ? (
      <>
        <span
          aria-hidden
          className={cn(
            'grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold',
            badges.alerts > 0 ? 'bg-brand text-on-brand' : 'bg-ink text-paper',
          )}
        >
          {badges.alerts > 0 ? '!' : badges.unread > 99 ? '99+' : badges.unread}
        </span>
        <span className="sr-only">({podNote})</span>
      </>
    ) : null;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r px-4 py-6 lg:flex">
        <Link href="/dashboard" className="px-3">
          <Logo />
        </Link>
        <nav aria-label="Main" className="mt-8 grid gap-1">
          {[...MAIN, ...extra].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? 'page' : undefined}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 font-medium text-ink-soft hover:bg-sunken hover:text-ink aria-[current=page]:bg-sunken aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <Icon className="size-5" aria-hidden />
              <span className="flex-1">{label}</span>
              {badge(href)}
            </Link>
          ))}
        </nav>
        <Link href="/crisis" className={cn(buttonStyles({ variant: 'danger' }), 'mt-auto w-full')}>
          <LifeBuoy aria-hidden /> Crisis lines
        </Link>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-paper/95 px-4 lg:hidden">
          <Link href="/dashboard" aria-label="PodLink, today">
            <Logo className="text-lg" />
          </Link>
          <div className="flex items-center gap-1">
            {extra.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-label={label} className={buttonStyles({ variant: 'ghost', size: 'icon' })}>
                <Icon aria-hidden />
              </Link>
            ))}
            <Link href="/crisis" className={buttonStyles({ variant: 'danger', size: 'sm' })}>
              Crisis lines
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-28 outline-none sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
          {children}
        </main>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {MAIN.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? 'page' : undefined}
            className="relative grid justify-items-center gap-0.5 py-2.5 text-xs font-medium text-ink-soft aria-[current=page]:font-bold aria-[current=page]:text-ink"
          >
            <Icon className="size-5.5" aria-hidden />
            {label}
            <span className="absolute top-1 left-1/2 ml-1.5">{badge(href)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageTitle({ children, note, action }: { children: ReactNode; note?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">{children}</h1>
        {note && <p className="mt-1.5 text-ink-soft">{note}</p>}
      </div>
      {action}
    </div>
  );
}
