import { NextResponse } from 'next/server';
import { ApiError, route } from '@/lib/api';
import { requireUser } from '@/lib/session';
import { readUpload } from '@/lib/uploads';

/** Pictures kept on this server. Chat pictures are for the pod they were sent to and nobody else. */
export const GET = route<{ path: string[] }>(async (_req, { path }) => {
  const user = await requireUser();
  const [folder, podId] = path;
  if (folder === 'pods' && podId !== user.podId) throw new ApiError(404, 'Not found.');
  const image = await readUpload(path.join('/'));
  if (!image) throw new ApiError(404, 'Not found.');
  return new NextResponse(new Uint8Array(image), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
});
