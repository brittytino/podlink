import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Onboarding } from '@/components/app/Onboarding';
import { aiConfigured } from '@/lib/ai';
import { randomDisplayName } from '@/lib/names';
import { getCurrentUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Welcome', robots: { index: false } };

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.onboardingComplete && user.podId) redirect('/dashboard');
  const names = [user.displayName ?? randomDisplayName(), ...Array.from({ length: 20 }, randomDisplayName)];
  return <Onboarding userId={user.id} names={names} timezone={user.timezone} companionAvailable={aiConfigured()} />;
}
