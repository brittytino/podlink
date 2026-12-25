'use client';

import { Ban, Ellipsis, Flag, ImagePlus, Send, SmilePlus, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api, messageOf } from '@/lib/client';
import type { PodView } from '@/lib/pod-view';
import type { Message } from '@/lib/serializers';
import { cn } from '@/lib/utils';
import { Avatar } from '../Avatar';
import { Button, buttonStyles } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { Field, inputStyles, Textarea } from '../ui/field';
import { Menu, MenuItem } from '../ui/menu';
import { useFallbackPolling, useLive, useLiveEvent } from './Live';
import { PodHeader } from './PodHeader';
import { useAction } from './useAction';

const EMOJI = ['👍', '❤️', '💪', '🎉', '🫂', '😂', '🙏', '👏', '🔥', '🌱', '😢', '😮'];

interface Page {
  messages: Message[];
  hasMore: boolean;
}

/** Adds newer copies of messages without losing ones already on the page. */
function merge(old: Message[], fresh: Message[]) {
  const byId = new Map(old.map((m) => [m.id, m]));
  for (const m of fresh) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

interface Props {
  pod: PodView;
  me: string;
  initial: Page;
  appUrl: string;
  pictures: boolean;
}

export function Chat({ pod, me, initial, appUrl, pictures }: Props) {
  const [messages, setMessages] = useState(initial.messages);
  const [hasMore, setHasMore] = useState(initial.hasMore);
  const [typing, setTyping] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [reporting, setReporting] = useState<Message | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { connected } = useLive();

  const latest = useCallback(() => {
    api<Page>('/api/messages').then((page) => setMessages((old) => merge(old, page.messages)), () => {});
  }, []);
  useFallbackPolling(latest, 6000);
  useLiveEvent('message:new', (m) => {
    setMessages((old) => merge(old, [m]));
    setTyping(null);
    if (!document.hidden) api('/api/messages/read', { method: 'POST' }).catch(() => {});
  });
  useLiveEvent('message:deleted', ({ id }) =>
    setMessages((old) => old.map((m) => (m.id === id ? { ...m, deleted: true, text: '', imageUrl: null, reactions: [] } : m))),
  );
  useLiveEvent('message:reactions', ({ id, reactions }) =>
    setMessages((old) => old.map((m) => (m.id === id ? { ...m, reactions } : m))),
  );
  useLiveEvent('typing', ({ userId, name }) => {
    if (userId === me || pod.blockedIds.includes(userId)) return;
    setTyping(name);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(null), 4000);
  });

  const visible = messages.filter((m) => !pod.blockedIds.includes(m.author.id));
  const lastId = visible.at(-1)?.id;
  useEffect(() => {
    if (atBottom.current) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lastId, typing]);

  async function older() {
    const box = list.current;
    const height = box?.scrollHeight ?? 0;
    try {
      const page = await api<Page>(`/api/messages?before=${messages[0].id}`);
      setMessages((old) => merge(old, page.messages));
      setHasMore(page.hasMore);
      requestAnimationFrame(() => box?.scrollTo({ top: box.scrollHeight - height }));
    } catch (error) {
      toast.error(messageOf(error));
    }
  }

  const myAlert = pod.alerts.find((a) => a.author.id === me);
  const othersAlert = pod.alerts.find((a) => a.author.id !== me);
  const { busy, run } = useAction();

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <PodHeader pod={pod} me={me} appUrl={appUrl} />
      <section aria-label="Pod chat" className="flex h-[calc(100dvh-13.5rem)] min-h-96 flex-col overflow-hidden rounded-3xl border bg-card lg:h-[calc(100dvh-5.5rem)]">
        {!connected && (
          <p role="status" className="border-b bg-sunken px-4 py-1.5 text-center text-sm text-ink-soft">
            Connecting… new messages may take a few seconds.
          </p>
        )}
        {othersAlert && (
          <p role="alert" className="border-b bg-brand-soft px-4 py-3 font-medium">
            {othersAlert.author.name} asked for support. A few kind words from you can help.
          </p>
        )}
        {myAlert && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-brand-soft px-4 py-2.5">
            <p className="font-medium">
              Your pod knows you need support.{' '}
              <Link href="/crisis" className="underline underline-offset-2">
                Crisis lines
              </Link>
            </p>
            <Button size="sm" variant="outline" busy={busy} onClick={() => run(() => api(`/api/alerts/${myAlert.id}/resolve`, { method: 'POST' }))}>
              I’m okay now
            </Button>
          </div>
        )}
        <div
          ref={list}
          onScroll={(e) => {
            const box = e.currentTarget;
            atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
          }}
          tabIndex={0}
          role="log"
          aria-label="Messages"
          className="flex-1 overflow-y-auto px-4 py-4"
        >
          {hasMore && (
            <div className="mb-4 text-center">
              <Button size="sm" variant="soft" onClick={older}>
                Older messages
              </Button>
            </div>
          )}
          {visible.length === 0 && <p className="py-12 text-center text-ink-soft">Nothing here yet. Say hello, or share why you started.</p>}
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-1">
            {visible.map((m, i) => (
              <Bubble key={m.id} m={m} me={me} previous={visible[i - 1]} onReport={() => setReporting(m)} />
            ))}
          </ol>
          <p aria-live="polite" className="h-6 pt-1 text-sm text-ink-soft">
            {typing && `${typing} is typing…`}
          </p>
        </div>
        <Composer
          alertId={othersAlert?.id}
          pictures={pictures}
          onSent={(m, help) => {
            atBottom.current = true;
            setMessages((old) => merge(old, [m]));
            if (help) setShowHelp(true);
          }}
        />
      </section>
      <Dialog open={showHelp} onOpenChange={setShowHelp} title="You don’t have to handle this alone" description="Your message was sent. Only you can see this.">
        <p>It sounds like things may be very hard right now. A trained person can talk with you, usually for free and at any hour.</p>
        <Link href="/crisis" className={buttonStyles({ size: 'lg', className: 'mt-4 w-full' })}>
          Find a crisis line
        </Link>
      </Dialog>
      <Report message={reporting} onClose={() => setReporting(null)} />
    </div>
  );
}

function Bubble({ m, me, previous, onReport }: { m: Message; me: string; previous?: Message; onReport: () => void }) {
  const mine = m.author.id === me;
  const time = new Date(m.createdAt);
  const newDay = !previous || new Date(previous.createdAt).toDateString() !== time.toDateString();
  const grouped = !newDay && previous.author.id === m.author.id && time.getTime() - new Date(previous.createdAt).getTime() < 300_000 && !m.autoReply;
  const { run } = useAction();
  const react = (emoji: string) => run(() => api(`/api/messages/${m.id}/reactions`, { method: 'POST', body: { emoji } }));

  return (
    <li className={cn('group', !grouped && 'mt-3')}>
      {newDay && (
        <p suppressHydrationWarning className="my-3 text-center text-sm text-ink-soft">
          {time.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      )}
      <div className={cn('flex items-end gap-2', mine && 'flex-row-reverse')}>
        {!mine && <span className="w-8 shrink-0">{!grouped && <Avatar id={m.author.id} name={m.author.name} url={m.author.avatarUrl} isAI={m.author.isAI} className="size-8" />}</span>}
        <div className={cn('max-w-[78%] min-w-0', mine && 'text-right')}>
          {!grouped && (
            <p className="mb-0.5 px-1 text-sm">
              <strong>{mine ? 'You' : m.author.name}</strong>
              {m.author.isAI && <span className="ml-1.5 rounded-md bg-sunken px-1.5 py-0.5 text-xs font-semibold">AI</span>}{' '}
              <time suppressHydrationWarning dateTime={m.createdAt} className="text-ink-soft">
                {time.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
              </time>
            </p>
          )}
          <div
            className={cn(
              'inline-block max-w-full rounded-2xl px-3.5 py-2 text-left break-words whitespace-pre-wrap',
              mine ? 'bg-ink text-paper' : 'bg-sunken',
              m.deleted && 'bg-transparent text-ink-soft italic ring-1 ring-line',
            )}
          >
            {m.autoReply && <span className="mb-1 block text-xs font-semibold text-ink-soft">Automatic reply, written in advance</span>}
            {m.deleted ? 'Message removed' : m.text}
            {m.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- private to the pod, already resized
              <img src={m.imageUrl} alt={`Picture from ${mine ? 'you' : m.author.name}`} loading="lazy" className={cn('max-h-80 rounded-xl', m.text && 'mt-2')} />
            )}
          </div>
          {m.reactions.length > 0 && (
            <div className={cn('mt-1 flex flex-wrap gap-1', mine && 'justify-end')}>
              {m.reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  onClick={() => react(r.emoji)}
                  aria-pressed={r.userIds.includes(me)}
                  className="rounded-full border bg-card px-2 py-0.5 text-sm aria-pressed:border-ink"
                >
                  {r.emoji} {r.userIds.length}
                </button>
              ))}
            </div>
          )}
        </div>
        {!m.deleted && (
          <div className="flex opacity-60 group-focus-within:opacity-100 group-hover:opacity-100">
            <Menu
              trigger={
                <Button variant="ghost" size="icon-sm" aria-label="Message options">
                  <Ellipsis aria-hidden />
                </Button>
              }
            >
              <div className="flex max-w-56 flex-wrap p-1" role="group" aria-label="React">
                {EMOJI.map((e) => (
                  <span key={e} className="w-1/6">
                    <MenuItem onSelect={() => react(e)}>
                      <span className="-mx-1.5 text-lg">{e}</span>
                    </MenuItem>
                  </span>
                ))}
              </div>
              {mine ? (
                <MenuItem danger onSelect={() => run(() => api(`/api/messages/${m.id}`, { method: 'DELETE' }))}>
                  <Trash2 aria-hidden /> Delete
                </MenuItem>
              ) : (
                !m.author.isAI && (
                  <>
                    <MenuItem onSelect={onReport}>
                      <Flag aria-hidden /> Report
                    </MenuItem>
                    <MenuItem danger onSelect={() => run(() => api(`/api/blocks/${m.author.id}`, { method: 'PUT' }), `You won’t see ${m.author.name}’s messages.`)}>
                      <Ban aria-hidden /> Block {m.author.name}
                    </MenuItem>
                  </>
                )
              )}
            </Menu>
          </div>
        )}
      </div>
    </li>
  );
}

function Composer({ alertId, pictures, onSent }: { alertId?: string; pictures: boolean; onSent: (m: Message, help: boolean) => void }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const { sendTyping } = useLive();

  async function send() {
    if (busy || (!text.trim() && !file)) return;
    setBusy(true);
    try {
      let imageUrl: string | undefined;
      if (file) {
        const form = new FormData();
        form.set('file', file);
        ({ imageUrl } = await api<{ imageUrl: string }>('/api/uploads', { method: 'POST', body: form }));
      }
      const { message, showHelp } = await api<{ message: Message; showHelp: boolean }>('/api/messages', { method: 'POST', body: { text, imageUrl, alertId } });
      setText('');
      setFile(null);
      onSent(message, showHelp);
    } catch (error) {
      toast.error(messageOf(error));
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  return (
    <form
      className="border-t p-3"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      {file && (
        <p className="mb-2 flex items-center gap-2 text-sm">
          <span className="truncate">{file.name}</span>
          <Button variant="ghost" size="icon-sm" aria-label="Remove picture" onClick={() => setFile(null)}>
            <X aria-hidden />
          </Button>
        </p>
      )}
      <div className="flex items-end gap-2">
        {pictures && (
          <label className={buttonStyles({ variant: 'ghost', size: 'icon', className: 'cursor-pointer focus-within:outline-3' })}>
            <ImagePlus aria-hidden />
            <span className="sr-only">Add a picture</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
            />
          </label>
        )}
        <Menu
          trigger={
            <Button variant="ghost" size="icon" aria-label="Add an emoji">
              <SmilePlus aria-hidden />
            </Button>
          }
        >
          <div className="flex max-w-56 flex-wrap p-1">
            {EMOJI.map((e) => (
              <span key={e} className="w-1/6">
                <MenuItem onSelect={() => setText((t) => t + e)}>
                  <span className="-mx-1.5 text-lg">{e}</span>
                </MenuItem>
              </span>
            ))}
          </div>
        </Menu>
        <textarea
          ref={input}
          aria-label="Message"
          placeholder={alertId ? 'Send some support…' : 'Message your pod…'}
          rows={1}
          maxLength={2000}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            sendTyping();
          }}
          onKeyDown={(e) => {
            // On touch keyboards Enter adds a line, as people expect there
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
              e.preventDefault();
              send();
            }
          }}
          className={cn(inputStyles, 'field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none py-2.5')}
        />
        <Button type="submit" size="icon" aria-label="Send" busy={busy}>
          {!busy && <Send aria-hidden />}
        </Button>
      </div>
    </form>
  );
}

function Report({ message, onClose }: { message: Message | null; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const { busy, run } = useAction();
  return (
    <Dialog
      open={message !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Report this message"
      description="A moderator will be able to read this message. The person who wrote it isn’t told who reported it."
    >
      <Field label="What’s wrong? (optional)">
        {(p) => <Textarea {...p} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />}
      </Field>
      <Button
        className="mt-4 w-full"
        busy={busy}
        onClick={async () => {
          if (await run(() => api(`/api/messages/${message!.id}/report`, { method: 'POST', body: { reason } }), 'Thank you. It has been reported.')) {
            setReason('');
            onClose();
          }
        }}
      >
        Send report
      </Button>
    </Dialog>
  );
}
