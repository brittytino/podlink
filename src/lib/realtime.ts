import { resolveSecrets } from '../../socket-auth.mjs';

/**
 * Pushes an event to browsers through the socket server. Best effort: if it is down, the change is
 * already saved and browsers fall back to asking for updates every few seconds.
 */
async function post(body: object): Promise<void> {
  const { emitSecret } = resolveSecrets();
  const url = process.env.SOCKET_EMIT_URL || `http://127.0.0.1:${process.env.SOCKET_EMIT_PORT || 3002}/emit`;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-emit-secret': emitSecret },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) console.error(`[realtime] socket server answered ${response.status}`);
  } catch {
    // Not running or not reachable. Browsers poll instead.
  }
}

export type RealtimeEvent =
  | 'message:new'
  | 'message:deleted'
  | 'message:reactions'
  | 'alert:new'
  | 'alert:resolved'
  | 'pod:changed'
  | 'check-in'
  | 'typing';

export const emitToPod = (podId: string, event: RealtimeEvent, data: unknown) =>
  post({ room: `pod-${podId}`, event, data });

/** Moves a member's open tabs to their new pod's room, or out of any room when podId is null. */
export const syncMember = (userId: string, podId: string | null) => post({ sync: { userId, podId } });
