import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';
import { ApiError } from './api';
import { cloudinaryEnabled, uploadsDir } from './env';

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const LOCAL_PREFIX = '/api/uploads/';
/** The only names we ever write, so a request can't climb out of the uploads folder. */
const SAFE_NAME = /^(avatars|pods\/[0-9a-f-]{36})\/[0-9a-f-]{36}\.webp$/;

/**
 * Re-encodes every picture. That drops EXIF data, which often holds the exact place a photo was
 * taken, and means we only ever serve files we made ourselves.
 */
async function reencode(file: File, box: { width: number; height: number; fit: 'cover' | 'inside' }) {
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, 'Pictures can be up to 8 MB.');
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, failOn: 'error' })
      .rotate()
      .resize({ ...box, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new ApiError(400, 'That file isn’t a picture we can read. Try a JPEG, PNG or WebP.');
  }
}

async function store(folder: string, image: Buffer): Promise<string> {
  const id = randomUUID();
  if (cloudinaryEnabled()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    return new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ public_id: id, folder: `podlink/${folder}` }, (error, result) =>
          result ? resolve(result.secure_url) : reject(error ?? new Error('Cloudinary returned nothing')),
        )
        .end(image);
    });
  }
  const root = uploadsDir();
  if (!root) throw new ApiError(409, 'Pictures are turned off on this server.');
  await mkdir(path.join(root, folder), { recursive: true });
  await writeFile(path.join(root, folder, `${id}.webp`), image);
  return `${LOCAL_PREFIX}${folder}/${id}.webp`;
}

export const saveAvatar = async (file: File) =>
  store('avatars', await reencode(file, { width: 256, height: 256, fit: 'cover' }));

export const savePodImage = async (podId: string, file: File) =>
  store(`pods/${podId}`, await reencode(file, { width: 1600, height: 1600, fit: 'inside' }));

/** Messages may only point at pictures uploaded here, for this pod. */
export function isPodImage(url: string, podId: string): boolean {
  if (url.startsWith(LOCAL_PREFIX)) {
    const name = url.slice(LOCAL_PREFIX.length);
    return SAFE_NAME.test(name) && name.startsWith(`pods/${podId}/`);
  }
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  return Boolean(
    cloud &&
      url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`) &&
      url.includes(`/podlink/pods/${podId}/`) &&
      !url.includes('..'),
  );
}

export async function readUpload(name: string): Promise<Buffer | null> {
  const root = uploadsDir();
  if (!root || !SAFE_NAME.test(name)) return null;
  return readFile(path.join(root, name)).catch(() => null);
}

/** Best effort: a file left behind is not worth failing a request over. */
export async function removeUpload(url: string | null): Promise<void> {
  if (!url) return;
  try {
    if (url.startsWith(LOCAL_PREFIX)) {
      const name = url.slice(LOCAL_PREFIX.length);
      const root = uploadsDir();
      if (root && SAFE_NAME.test(name)) await rm(path.join(root, name), { force: true });
    } else if (cloudinaryEnabled()) {
      const publicId = url.match(/\/(podlink\/[\w/-]+)\.\w+$/)?.[1];
      if (publicId) {
        cloudinary.config({
          cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
          api_key: process.env.CLOUDINARY_API_KEY,
          api_secret: process.env.CLOUDINARY_API_SECRET,
        });
        await cloudinary.uploader.destroy(publicId);
      }
    }
  } catch (error) {
    console.error('[uploads] could not remove a file:', error instanceof Error ? error.message : error);
  }
}
