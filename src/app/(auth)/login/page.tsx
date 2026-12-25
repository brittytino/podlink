import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/AuthForms';
import { googleEnabled } from '@/lib/env';
import { getCurrentUser } from '@/lib/session';
import { safeNext } from '@/lib/utils';

export const metadata: Metadata = { title: 'Sign in' };

type Query = Promise<{ next?: string; error?: string; code?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const next = safeNext(query.next);
  if (await getCurrentUser()) redirect(next);
  return <LoginForm next={next} google={googleEnabled()} code={query.code ?? query.error} />;
}
