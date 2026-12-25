'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import ReCAPTCHA from 'react-google-recaptcha';
import { api, messageOf, RequestError } from '@/lib/client';
import { Button } from './ui/button';
import { Field, FormError, Input } from './ui/field';

const link = 'font-semibold text-brand underline underline-offset-4';

const SIGN_IN_ERRORS: Record<string, string> = {
  credentials: 'That email and password don’t match an account.',
  unverified: 'Confirm your email first. Check your inbox for the link.',
  suspended: 'This account has been suspended.',
  rate_limited: 'Too many tries. Wait 15 minutes, then try again.',
  signups_closed: 'This server isn’t taking new members right now.',
};
const signInError = (code?: string | null) => (code ? (SIGN_IN_ERRORS[code] ?? 'We couldn’t sign you in. Try again.') : '');

function useForm(work: (values: Record<string, string>) => Promise<void>, initial = '') {
  const [error, setError] = useState(initial);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      await work(values);
    } catch (problem) {
      setError(messageOf(problem));
    }
    setBusy(false);
  };
  return { error, busy, onSubmit };
}

const Title = ({ children }: { children: ReactNode }) => <h1 className="mb-6 text-3xl font-bold">{children}</h1>;
const Email = () => <Field label="Email">{(p) => <Input {...p} name="email" type="email" autoComplete="email" required />}</Field>;

function Google({ next }: { next: string }) {
  return (
    <>
      <Button variant="outline" size="lg" className="mt-4 w-full" onClick={() => signIn('google', { redirectTo: next })}>
        Continue with Google
      </Button>
      <p className="mt-2 text-center text-sm text-ink-soft">We only keep the email address, never your name or photo.</p>
    </>
  );
}

export function LoginForm({ next, google, code }: { next: string; google: boolean; code?: string }) {
  const router = useRouter();
  const [unverified, setUnverified] = useState('');
  const form = useForm(async ({ email, password }) => {
    const result = await signIn('credentials', { email, password, redirect: false });
    if (result?.error) {
      setUnverified(result.code === 'unverified' ? email : '');
      throw new RequestError(signInError(result.code ?? result.error), 401);
    }
    router.push(next);
    router.refresh();
  }, signInError(code));
  return (
    <>
      <Title>Welcome back</Title>
      <form onSubmit={form.onSubmit} className="grid gap-4">
        <Field label="Email">{(p) => <Input {...p} name="email" autoComplete="username" required />}</Field>
        <Field label="Password">{(p) => <Input {...p} name="password" type="password" autoComplete="current-password" required />}</Field>
        <FormError>{form.error}</FormError>
        {unverified && (
          <Link href={`/verify-email?email=${encodeURIComponent(unverified)}`} className={link}>
            Send a new link
          </Link>
        )}
        <Button type="submit" size="lg" busy={form.busy}>
          Sign in
        </Button>
      </form>
      {google && <Google next={next} />}
      <p className="mt-6 flex justify-between">
        <Link href="/forgot-password" className={link}>
          Forgot password?
        </Link>
        <Link href={`/register?next=${encodeURIComponent(next)}`} className={link}>
          Create an account
        </Link>
      </p>
    </>
  );
}

export function RegisterForm({ next, google, siteKey }: { next: string; google: boolean; siteKey: string | null }) {
  const router = useRouter();
  const [sentTo, setSentTo] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);
  const form = useForm(async ({ email, password, ofAge }) => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const answer = await api<{ next: string }>('/api/auth/register', {
      method: 'POST',
      body: { email, password, ofAge: ofAge === 'on', timezone, captcha: captcha ?? undefined },
    });
    if (answer.next === 'check-email') return setSentTo(email);
    await signIn('credentials', { email, password, redirect: false });
    router.push(next);
    router.refresh();
  });
  if (sentTo) {
    return (
      <>
        <Title>Check your email</Title>
        <p>
          We sent a link to <strong>{sentTo}</strong>. Open it to finish signing up.
        </p>
        <p className="mt-4">
          Nothing there?{' '}
          <Link href={`/verify-email?email=${encodeURIComponent(sentTo)}`} className={link}>
            Send it again
          </Link>
        </p>
      </>
    );
  }
  return (
    <>
      <Title>Create your account</Title>
      <form onSubmit={form.onSubmit} className="grid gap-4">
        <Email />
        <Field label="Password" hint="At least 10 characters. A few random words work well.">
          {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" minLength={10} required />}
        </Field>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="ofAge" required className="mt-1 size-5 accent-(--brand)" />
          <span>
            I’m 16 or older and I agree to the{' '}
            <Link href="/terms" className={link}>
              terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className={link}>
              privacy policy
            </Link>
            .
          </span>
        </label>
        {siteKey && <ReCAPTCHA sitekey={siteKey} onChange={setCaptcha} />}
        <FormError>{form.error}</FormError>
        <Button type="submit" size="lg" busy={form.busy}>
          Create account
        </Button>
      </form>
      {google && <Google next={next} />}
      <p className="mt-6">
        Already have one?{' '}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className={link}>
          Sign in
        </Link>
      </p>
    </>
  );
}

export function VerifyForm({ token, email }: { token?: string; email?: string }) {
  const [state, setState] = useState<'start' | 'verified' | 'sent'>('start');
  const verify = useForm(async () => {
    await api('/api/auth/verify-email', { method: 'POST', body: { token } });
    setState('verified');
  });
  const resend = useForm(async (values) => {
    await api('/api/auth/resend-verification', { method: 'POST', body: { email: values.email } });
    setState('sent');
  });
  if (state === 'verified') {
    return (
      <>
        <Title>Email confirmed</Title>
        <Button asChild size="lg">
          <Link href="/login">Sign in</Link>
        </Button>
      </>
    );
  }
  return (
    <>
      <Title>Confirm your email</Title>
      {token && (
        <form onSubmit={verify.onSubmit} className="mb-8 grid gap-4">
          <FormError>{verify.error}</FormError>
          <Button type="submit" size="lg" busy={verify.busy}>
            Confirm my email
          </Button>
        </form>
      )}
      {(!token || verify.error) &&
        (state === 'sent' ? (
          <p role="status">If that address is waiting to be confirmed, a new link is on its way.</p>
        ) : (
          <form onSubmit={resend.onSubmit} className="grid gap-4">
            <Field label="Email">{(p) => <Input {...p} name="email" type="email" defaultValue={email} required />}</Field>
            <FormError>{resend.error}</FormError>
            <Button type="submit" variant="outline" busy={resend.busy}>
              Send a new link
            </Button>
          </form>
        ))}
    </>
  );
}

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const form = useForm(async ({ email }) => {
    await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
    setSent(true);
  });
  return (
    <>
      <Title>Reset your password</Title>
      {sent ? (
        <p role="status">If there’s an account with that address, a link is on its way. It works for one hour.</p>
      ) : (
        <form onSubmit={form.onSubmit} className="grid gap-4">
          <Email />
          <FormError>{form.error}</FormError>
          <Button type="submit" size="lg" busy={form.busy}>
            Email me a link
          </Button>
        </form>
      )}
      <p className="mt-6">
        <Link href="/login" className={link}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const form = useForm(async ({ password }) => {
    await api('/api/auth/reset-password', { method: 'POST', body: { token, password } });
    setDone(true);
  });
  return (
    <>
      <Title>{done ? 'Password changed' : 'Choose a new password'}</Title>
      {done ? (
        <Button asChild size="lg">
          <Link href="/login">Sign in</Link>
        </Button>
      ) : (
        <form onSubmit={form.onSubmit} className="grid gap-4">
          <Field label="New password" hint="At least 10 characters.">
            {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" minLength={10} required />}
          </Field>
          <FormError>{form.error}</FormError>
          <Button type="submit" size="lg" busy={form.busy}>
            Save password
          </Button>
        </form>
      )}
    </>
  );
}
