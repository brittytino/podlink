import nodemailer, { type Transporter } from 'nodemailer';
import { appUrl, emailEnabled } from './env';

let transporter: Transporter | null = null;

function transport(): Transporter {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD } = process.env;
  const port = Number(SMTP_PORT) || 587;
  return (transporter ??= nodemailer.createTransport({
    host: SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: SMTP_SECURE ? SMTP_SECURE === 'true' : port === 465,
    ...(SMTP_USER && { auth: { user: SMTP_USER, pass: SMTP_PASSWORD } }),
  }));
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

interface Email {
  subject: string;
  paragraphs: string[];
  action?: { label: string; path: string };
  footer?: string;
}

/** Plain on purpose. Emails can be seen over a shoulder, so none of them mention a habit or a goal. */
export async function sendEmail(to: string, { subject, paragraphs, action, footer }: Email): Promise<boolean> {
  if (!emailEnabled()) return false;
  const link = action && `${appUrl()}${action.path}`;
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#faf7f5;padding:32px 16px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#2b2320">
<table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;padding:32px"><tr><td>
<p style="margin:0 0 24px;font-weight:700;font-size:18px;color:#b3303f">PodLink</p>
${paragraphs.map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55">${escape(p)}</p>`).join('\n')}
${action ? `<p style="margin:24px 0"><a href="${escape(link!)}" style="display:inline-block;background:#b3303f;color:#fff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:999px">${escape(action.label)}</a></p><p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#6d605a">Or open this link: ${escape(link!)}</p>` : ''}
${footer ? `<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#6d605a">${escape(footer)}</p>` : ''}
</td></tr></table></body></html>`;
  const text = [...paragraphs, link && `${action.label}: ${link}`, footer].filter(Boolean).join('\n\n');
  try {
    await transport().sendMail({
      from: process.env.SMTP_FROM || `PodLink <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (error) {
    console.error('[email] could not send:', error instanceof Error ? error.message : error);
    return false;
  }
}

export const sendVerificationEmail = (to: string, token: string) =>
  sendEmail(to, {
    subject: 'Confirm your email for PodLink',
    paragraphs: ['Welcome. Confirm this is your address and you can sign in.'],
    action: { label: 'Confirm email', path: `/verify-email?token=${token}` },
    footer: 'The link works for 24 hours. If you did not sign up, ignore this email and nothing will happen.',
  });

export const sendAlreadyRegisteredEmail = (to: string) =>
  sendEmail(to, {
    subject: 'You already have a PodLink account',
    paragraphs: [
      'Someone, hopefully you, tried to sign up with this address. You already have an account, so there is nothing to create.',
    ],
    action: { label: 'Sign in', path: '/login' },
    footer: 'Forgot your password? You can reset it from the sign-in page. If this was not you, you can ignore it.',
  });

export const sendPasswordResetEmail = (to: string, token: string) =>
  sendEmail(to, {
    subject: 'Reset your PodLink password',
    paragraphs: ['Use the button below to choose a new password. It signs you out everywhere else.'],
    action: { label: 'Choose a new password', path: `/reset-password?token=${token}` },
    footer: 'The link works for one hour. If you did not ask for it, ignore this email and your password stays the same.',
  });

export const sendReminderEmail = (to: string) =>
  sendEmail(to, {
    subject: 'Your check-in is waiting',
    paragraphs: ['You have not checked in today. It takes a few seconds, and any honest answer is a good one.'],
    action: { label: 'Check in', path: '/dashboard' },
    footer: 'You asked for this reminder. You can change the time or turn it off under Settings in PodLink.',
  });
