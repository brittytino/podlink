/** Server-side configuration. Only DATABASE_URL, NEXTAUTH_SECRET and NEXTAUTH_URL are required. */
const has = (...names: string[]) => names.every((name) => Boolean(process.env[name]?.trim()));

export function appUrl(): string {
  const url =
    process.env.NEXTAUTH_URL ||
    process.env.AUTH_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    'http://localhost:3000';
  return url.replace(/\/+$/, '');
}

export const authSecret = () => process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

export const emailEnabled = () => has('SMTP_HOST', 'SMTP_FROM') || has('SMTP_USER', 'SMTP_PASSWORD');
export const googleEnabled = () => has('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET');
export const captchaEnabled = () => has('RECAPTCHA_SECRET_KEY', 'NEXT_PUBLIC_RECAPTCHA_SITE_KEY');
export const pushEnabled = () => has('VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY');
export const cloudinaryEnabled = () => has('CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET');

/** Where uploads live when Cloudinary is not used. Vercel's disk is read-only, so it needs Cloudinary. */
export const uploadsDir = () => process.env.UPLOADS_DIR || (process.env.VERCEL ? null : './data/uploads');
export const uploadsEnabled = () => cloudinaryEnabled() || uploadsDir() !== null;
export const signupsOpen = () => process.env.DISABLE_SIGNUPS !== 'true';
