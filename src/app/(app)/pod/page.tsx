import type { Metadata } from 'next';
import { Chat } from '@/components/app/Chat';
import { JoinPod } from '@/components/app/JoinPod';
import { LiveRefresh } from '@/components/app/Live';
import { PageTitle } from '@/components/app/Shell';
import { aiConfigured } from '@/lib/ai';
import { listMessages } from '@/lib/chat';
import { appUrl, uploadsEnabled } from '@/lib/env';
import { pageUser } from '@/lib/page-user';
import { podFor } from '@/lib/pod-view';

export const metadata: Metadata = { title: 'Pod' };

export default async function PodPage() {
  const user = await pageUser();
  if (!user.podId) {
    return (
      <>
        <PageTitle note="You can change your mind any time.">Choose your pod</PageTitle>
        <JoinPod companionAvailable={aiConfigured()} />
      </>
    );
  }
  const viewer = { id: user.id, podId: user.podId };
  const [pod, page] = await Promise.all([podFor(viewer), listMessages(viewer)]);
  return (
    <>
      <LiveRefresh />
      <Chat key={pod.id} pod={pod} me={user.id} initial={page} appUrl={appUrl()} pictures={uploadsEnabled()} />
    </>
  );
}
