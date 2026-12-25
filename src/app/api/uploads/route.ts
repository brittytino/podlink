import { ApiError, route } from '@/lib/api';
import { limit } from '@/lib/rate-limit';
import { requirePodMember } from '@/lib/session';
import { savePodImage } from '@/lib/uploads';

/** A picture for the pod chat. Send the returned address with the message. */
export const POST = route(async (req) => {
  const user = await requirePodMember();
  await limit('upload', user.id);
  const file = (await req.formData()).get('file');
  if (!(file instanceof File)) throw new ApiError(400, 'Choose a picture first.');
  return { imageUrl: await savePodImage(user.podId, file) };
});
