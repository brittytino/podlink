import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LiveProvider } from '@/components/app/Live';
import { Shell } from '@/components/app/Shell';
import { notificationsFor } from '@/lib/notifications';
import { getCurrentUser } from '@/lib/session';

export const metadata: Metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!user.onboardingComplete) redirect('/onboarding');
  return (
    <LiveProvider>
      <Shell userId={user.id} isAdmin={user.role === 'ADMIN'} badges={await notificationsFor(user)}>
        {children}
      </Shell>
    </LiveProvider>
  );
}
