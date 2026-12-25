import type { Metadata } from 'next';
import { Invite } from '@/components/Invite';
import { normalizeInviteCode } from '@/lib/names';
import { getCurrentUser } from '@/lib/session';

export const metadata: Metadata = { title: 'You’re invited', robots: { index: false } };

/** Doesn't say whether the code is real. That is only checked, and rate limited, when joining. */
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeInviteCode((await params).code).slice(0, 12);
  return <Invite code={code} signedIn={Boolean(await getCurrentUser())} />;
}
