import { ApiError } from './api';
import { captchaEnabled } from './env';

export async function verifyCaptcha(token: string | undefined): Promise<void> {
  if (!captchaEnabled()) return;
  if (!token) throw new ApiError(400, 'Tick the “I’m not a robot” box to continue.');
  let ok = false;
  try {
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: process.env.RECAPTCHA_SECRET_KEY!, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    ok = ((await response.json()) as { success?: boolean }).success === true;
  } catch (error) {
    console.error('[captcha] check failed:', error instanceof Error ? error.message : error);
  }
  if (!ok) throw new ApiError(400, 'The “I’m not a robot” check didn’t go through. Try it again.');
}
