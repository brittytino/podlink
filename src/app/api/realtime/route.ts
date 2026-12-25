import { ApiError, route } from '@/lib/api';
import { requireUser } from '@/lib/session';
import { resolveSecrets, signSocketToken } from '../../../../socket-auth.mjs';

export const dynamic = 'force-dynamic';

/** A ten-minute pass for the realtime server. The pod comes from the database, never from the browser. */
export const GET = route(async () => {
  const user = await requireUser();
  const { tokenSecret } = resolveSecrets();
  if (!tokenSecret) throw new ApiError(503, 'Live updates are not configured.');
  const claims = { sub: user.id, name: user.displayName ?? 'Member', podId: user.podId };
  return {
    token: signSocketToken(claims, tokenSecret, { ttlSeconds: 600 }),
    // Null means "same address as the app"
    url: process.env.SOCKET_PUBLIC_URL || process.env.NEXT_PUBLIC_SOCKET_URL || null,
  };
});
