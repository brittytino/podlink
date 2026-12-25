'use client';

import { useRouter } from 'next/navigation';
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Message, Reaction, SupportAlert } from '@/lib/serializers';
import { api } from '@/lib/client';

export interface LiveEvents {
  'message:new': Message;
  'message:deleted': { id: string };
  'message:reactions': { id: string; reactions: Reaction[] };
  'alert:new': SupportAlert;
  'alert:resolved': { id: string };
  'pod:changed': object;
  'check-in': { userId: string; podComplete: boolean };
  typing: { userId: string; name: string };
}

interface Live {
  /** False while disconnected. Pages that need fresh data then ask for it every few seconds. */
  connected: boolean;
  online: ReadonlySet<string>;
  on: <E extends keyof LiveEvents>(event: E, handler: (data: LiveEvents[E]) => void) => () => void;
  sendTyping: () => void;
}

const LiveContext = createContext<Live | null>(null);

/** One connection for the whole app, shared by every page. */
export function LiveProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState<ReadonlySet<string>>(new Set());
  const handlers = useRef(new Map<string, Set<(data: never) => void>>());
  const socket = useRef<Socket | null>(null);

  useEffect(() => {
    let closed = false;
    const pass = () => api<{ token: string; url: string | null }>('/api/realtime');

    const start = async () => {
      let first: Awaited<ReturnType<typeof pass>> | null = await pass();
      if (closed) return;
      const connection = io(first.url ?? window.location.origin, {
        // Tokens last ten minutes, so every reconnection asks for a new one
        auth: (done) => {
          const ready = first;
          first = null;
          if (ready) done({ token: ready.token });
          else pass().then(({ token }) => done({ token }), () => done({}));
        },
        addTrailingSlash: false,
        reconnectionDelayMax: 20_000,
      });
      socket.current = connection;
      connection.on('connect', () => setConnected(true));
      connection.on('disconnect', () => {
        setConnected(false);
        setOnline(new Set());
      });
      connection.on('presence', ({ userIds }: { userIds: string[] }) => setOnline(new Set(userIds)));
      connection.onAny((event: string, data: unknown) => handlers.current.get(event)?.forEach((handler) => handler(data as never)));
      // A refused token stops automatic retries, so try again by hand
      connection.on('connect_error', () => {
        if (!connection.active) setTimeout(() => !closed && connection.connect(), 10_000);
      });
    };
    start().catch(() => {});
    return () => {
      closed = true;
      socket.current?.close();
    };
  }, []);

  const value = useMemo<Live>(
    () => ({
      connected,
      online,
      on: (event, handler) => {
        const set = handlers.current.get(event) ?? new Set();
        handlers.current.set(event, set);
        set.add(handler as (data: never) => void);
        return () => void set.delete(handler as (data: never) => void);
      },
      sendTyping: () => socket.current?.volatile.emit('typing'),
    }),
    [connected, online],
  );
  return <LiveContext value={value}>{children}</LiveContext>;
}

export function useLive(): Live {
  const live = use(LiveContext);
  if (!live) throw new Error('useLive needs a LiveProvider');
  return live;
}

/** Runs `handler` whenever the event arrives. The handler can change between renders. */
export function useLiveEvent<E extends keyof LiveEvents>(event: E, handler: (data: LiveEvents[E]) => void) {
  const { on } = useLive();
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => on(event, (data) => latest.current(data)), [event, on]);
}

/** Calls `refresh` every few seconds, but only while live updates are down and the tab is visible. */
export function useFallbackPolling(refresh: () => void, everyMs = 10_000) {
  const { connected } = useLive();
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    if (connected) {
      latest.current(); // Catch up on anything missed while away
      return;
    }
    const timer = setInterval(() => !document.hidden && latest.current(), everyMs);
    return () => clearInterval(timer);
  }, [connected, everyMs]);
}

/** Reloads the page's server data when the pod changes, or someone checks in. */
export function LiveRefresh() {
  const router = useRouter();
  useLiveEvent('pod:changed', () => router.refresh());
  useLiveEvent('check-in', () => router.refresh());
  useLiveEvent('alert:new', () => router.refresh());
  useLiveEvent('alert:resolved', () => router.refresh());
  useFallbackPolling(() => router.refresh(), 20_000);
  return null;
}
