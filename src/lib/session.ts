import { cache } from 'react';
import { ApiError } from './api';
import { auth } from './auth';
import { prisma } from './prisma';

/**
 * The signed-in member, read fresh from the database. Null when signed out, suspended, deleted, or
 * signed in before the last password change.
 */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.isAI || user.suspendedAt || user.sessionVersion !== session.user.sessionVersion) return null;
  return user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Every API route takes identity from here, never from the request body. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, 'Sign in to continue.', 'signed_out');
  return user;
}

export async function requirePodMember(): Promise<CurrentUser & { podId: string }> {
  const user = await requireUser();
  if (!user.podId) throw new ApiError(409, 'Join a pod first.', 'no_pod');
  return user as CurrentUser & { podId: string };
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  // Same answer as a page that does not exist
  if (user.role !== 'ADMIN') throw new ApiError(404, 'Not found.');
  return user;
}
