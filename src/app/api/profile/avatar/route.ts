import { ApiError, route } from '@/lib/api';
import { prisma } from '@/lib/prisma';
import { limit } from '@/lib/rate-limit';
import { emitToPod } from '@/lib/realtime';
import { requireUser } from '@/lib/session';
import { removeUpload, saveAvatar } from '@/lib/uploads';

export const POST = route(async (req) => {
  const user = await requireUser();
  await limit('upload', user.id);
  const file = (await req.formData()).get('file');
  if (!(file instanceof File)) throw new ApiError(400, 'Choose a picture first.');
  const avatarUrl = await saveAvatar(file);
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl } });
  await removeUpload(user.avatarUrl);
  if (user.podId) await emitToPod(user.podId, 'pod:changed', {});
  return { avatarUrl };
});

export const DELETE = route(async () => {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: null } });
  await removeUpload(user.avatarUrl);
  if (user.podId) await emitToPod(user.podId, 'pod:changed', {});
});
