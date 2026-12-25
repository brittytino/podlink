'use client';

import { Copy, LogOut, RefreshCw, UserMinus, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/client';
import type { PodView } from '@/lib/pod-view';
import { cn, plural } from '@/lib/utils';
import { Avatar } from '../Avatar';
import { PodRing } from '../PodRing';
import { Button } from '../ui/button';
import { Confirm } from '../ui/confirm';
import { Dialog } from '../ui/dialog';
import { useLive } from './Live';
import { AskForSupport } from './Support';
import { useAction } from './useAction';

interface Props {
  pod: PodView;
  me: string;
  appUrl: string;
}

/** A side panel on wide screens; a slim bar that opens the same panel on small ones. */
export function PodHeader(props: Props) {
  const { pod } = props;
  return (
    <>
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <h1 className="min-w-0 truncate text-xl font-bold">{pod.name}</h1>
        <div className="flex shrink-0 gap-2">
          <Dialog
            trigger={
              <Button variant="outline" size="sm">
                <Users aria-hidden /> {pod.members.length}
                <span className="sr-only">members and options</span>
              </Button>
            }
            title={pod.name}
          >
            <Panel {...props} />
          </Dialog>
          <AskForSupport className="h-9 px-3 text-sm" />
        </div>
      </div>
      <aside className="order-last hidden lg:block">
        <h1 className="mb-4 text-2xl font-bold">{pod.name}</h1>
        <Panel {...props} />
        <AskForSupport className="mt-5 w-full" />
      </aside>
    </>
  );
}

function Panel({ pod, me, appUrl }: Props) {
  const { online } = useLive();
  const { busy, run } = useAction();
  const router = useRouter();
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const people = pod.members.filter((m) => !m.isAI);
  const link = `${appUrl}/join/${pod.inviteCode}`;

  return (
    <div className="grid gap-5">
      <PodRing members={pod.members} className="mx-auto w-full max-w-52">
        <strong className="font-display text-2xl tabular-nums">{pod.totalStreak}</strong>
        <span className="text-xs text-ink-soft">streak days</span>
      </PodRing>
      <ul className="grid gap-2.5">
        {pod.members.map((m) => (
          <li key={m.id} className="flex items-center gap-2.5">
            <Avatar id={m.id} name={m.name} url={m.avatarUrl} isAI={m.isAI} className="size-9" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-semibold">
                {m.name}
                {m.id === me && ' (you)'}
              </span>
              <span className="block truncate text-sm text-ink-soft">
                {m.isAI ? 'AI companion' : [plural(m.streak, 'day'), m.goal].filter(Boolean).join(' · ')}
              </span>
            </span>
            {!m.isAI && (
              <span className={cn('size-2.5 rounded-full', online.has(m.id) ? 'bg-good-bright' : 'border border-line-strong')}>
                <span className="sr-only">{online.has(m.id) ? 'online' : 'away'}</span>
              </span>
            )}
            {pod.isOwner && pod.kind === 'private' && m.id !== me && (
              <Button variant="ghost" size="icon-sm" aria-label={`Remove ${m.name}`} onClick={() => setRemoving(m)}>
                <UserMinus aria-hidden />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {pod.inviteCode && (
        <div className="rounded-2xl bg-sunken p-4">
          <p className="text-sm text-ink-soft">
            Invite code ({people.length} of {pod.maxMembers} places taken)
          </p>
          <p className="font-display text-xl font-bold tracking-wider">{pod.inviteCode}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Link copied.'), () => toast(link))}
            >
              <Copy aria-hidden /> Copy link
            </Button>
            {pod.isOwner && (
              <Button size="sm" variant="ghost" busy={busy} onClick={() => run(() => api('/api/pod/invite', { method: 'POST' }), 'New code made. The old one no longer works.')}>
                <RefreshCw aria-hidden /> New code
              </Button>
            )}
          </div>
        </div>
      )}
      <Confirm
        trigger={
          <Button variant="ghost" size="sm" className="justify-self-start">
            <LogOut aria-hidden /> Leave pod
          </Button>
        }
        title={`Leave ${pod.name}?`}
        description="You’ll lose access to this chat. Your streak and check-ins stay with you, and you can choose another pod."
        action="Leave pod"
        onConfirm={() => run(() => api('/api/pod/leave', { method: 'POST' })).then((ok) => ok && router.push('/pod'))}
      />
      <Confirm
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        description="They lose access to the chat straight away, and the invite code changes."
        action="Remove"
        onConfirm={() => run(() => api(`/api/pod/members/${removing!.id}`, { method: 'DELETE' }))}
      />
    </div>
  );
}
