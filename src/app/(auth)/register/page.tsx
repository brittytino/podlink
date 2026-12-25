import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/AuthForms';
import { captchaEnabled, googleEnabled, signupsOpen } from '@/lib/env';
import { getCurrentUser } from '@/lib/session';
import { safeNext } from '@/lib/utils';

export const metadata: Metadata = { title: 'Create an account' };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  if (!signupsOpen()) return <h1 className="text-3xl font-bold">This server isn’t taking new members right now.</h1>;
  return <RegisterForm next={next} google={googleEnabled()} siteKey={captchaEnabled() ? process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY! : null} />;
}
