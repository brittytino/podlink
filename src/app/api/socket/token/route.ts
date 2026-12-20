import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth-helper';
import prisma from '@/lib/prisma';
import { signSocketToken, resolveSecrets } from '../../../../../socket-auth.mjs';

export const dynamic = 'force-dynamic';

/**
 * Issues a short-lived token the browser presents to the socket server.
 * The pod id comes from the database, never from the client.
 */
export async function GET() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tokenSecret } = resolveSecrets();
  if (!tokenSecret) {
    return NextResponse.json({ error: 'Socket authentication is not configured' }, { status: 503 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, username: true, podId: true },
  });
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const token = signSocketToken(
    { sub: user.id, username: user.username, podId: user.podId },
    tokenSecret,
    { ttlSeconds: 600 }
  );
  return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } });
}
