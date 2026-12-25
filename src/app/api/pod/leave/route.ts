import { route } from '@/lib/api';
import { leavePod } from '@/lib/pods';
import { emitToPod, syncMember } from '@/lib/realtime';
import { requirePodMember } from '@/lib/session';

export const POST = route(async () => {
  const user = await requirePodMember();
  await leavePod(user.id, user.podId);
  await syncMember(user.id, null);
  await emitToPod(user.podId, 'pod:changed', {});
});
