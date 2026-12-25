import type { Metadata } from 'next';
import { SettingsForms } from '@/components/app/SettingsForms';
import { PageTitle } from '@/components/app/Shell';
import { emailEnabled, pushEnabled, uploadsEnabled } from '@/lib/env';
import { parseAvailability } from '@/lib/matching';
import { pageUser } from '@/lib/page-user';
import { prisma } from '@/lib/prisma';
import { safeAvatar } from '@/lib/serializers';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const user = await pageUser();
  const [secret, blocks] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { password: true } }),
    prisma.userBlock.findMany({ where: { blockerId: user.id }, select: { blocked: { select: { id: true, displayName: true } } } }),
  ]);
  return (
    <>
      <PageTitle>Settings</PageTitle>
      <SettingsForms
        data={{
          id: user.id,
          email: user.email,
          displayName: user.displayName ?? '',
          avatarUrl: safeAvatar(user.avatarUrl),
          awayNote: user.availabilityMessage ?? '',
          goal: { goalType: user.goalType ?? 'QUIT_HABIT', goalCategory: user.goalCategory ?? '', goalDescription: user.goalDescription ?? '' },
          time: { timezone: user.timezone, ...parseAvailability(user.availabilityHours) },
          remindersEnabled: user.remindersEnabled,
          reminderHour: user.reminderHour,
          hasPassword: Boolean(secret.password),
          uploads: uploadsEnabled(),
          emailReminders: emailEnabled(),
          vapidKey: pushEnabled() ? process.env.VAPID_PUBLIC_KEY! : null,
          blocked: blocks.map(({ blocked }) => ({ id: blocked.id, name: blocked.displayName ?? 'Member' })),
        }}
      />
    </>
  );
}
