import { route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { requirePodMember } from '@/lib/session';

export const POST = route(async () => {
  const user = await requirePodMember();
  await prisma.user.update({ where: { id: user.id }, data: { podLastReadAt: new Date() } });
});
