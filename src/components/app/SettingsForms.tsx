'use client';

import { signIn, signOut } from 'next-auth/react';
import { useTheme } from 'next-themes';
import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { api, messageOf } from '@/lib/client';
import { Avatar } from '../Avatar';
import { Button, buttonStyles } from '../ui/button';
import { Card } from '../ui/card';
import { Dialog } from '../ui/dialog';
import { Field, Input, Select, Textarea } from '../ui/field';
import { Switch } from '../ui/switch';
import { GoalFields, TimeFields, type GoalValue, type TimeValue } from './ProfileFields';
import { useAction } from './useAction';

export interface SettingsData {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  awayNote: string;
  goal: GoalValue;
  time: TimeValue;
  remindersEnabled: boolean;
  reminderHour: number;
  hasPassword: boolean;
  uploads: boolean;
  emailReminders: boolean;
  vapidKey: string | null;
  blocked: { id: string; name: string }[];
}

function Section({ title, children, onSubmit, busy }: { title: string; children: ReactNode; onSubmit?: () => void; busy?: boolean }) {
  return (
    <Card>
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {onSubmit ? (
        <form
          className="grid gap-4"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          {children}
          <Button type="submit" className="justify-self-start" busy={busy}>
            Save
          </Button>
        </form>
      ) : (
        <div className="grid gap-4">{children}</div>
      )}
    </Card>
  );
}

export function SettingsForms({ data }: { data: SettingsData }) {
  const { busy, run } = useAction();
  const [name, setName] = useState(data.displayName);
  const [awayNote, setAwayNote] = useState(data.awayNote);
  const [goal, setGoal] = useState(data.goal);
  const [time, setTime] = useState(data.time);
  const save = (body: object) => run(() => api('/api/profile', { method: 'PATCH', body }), 'Saved.');

  return (
    <div className="grid gap-4">
      <Section title="You" busy={busy} onSubmit={() => save({ displayName: name, awayNote })}>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar id={data.id} name={name} url={data.avatarUrl} className="size-20" />
          {data.uploads && (
            <label className={buttonStyles({ variant: 'outline', size: 'sm', className: 'cursor-pointer focus-within:outline-3' })}>
              Upload a picture
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const form = new FormData();
                  form.set('file', file);
                  run(() => api('/api/profile/avatar', { method: 'POST', body: form }), 'Picture updated.');
                  e.target.value = '';
                }}
              />
            </label>
          )}
          {data.avatarUrl && (
            <Button variant="ghost" size="sm" onClick={() => run(() => api('/api/profile/avatar', { method: 'DELETE' }))}>
              Remove it
            </Button>
          )}
        </div>
        <Field label="Name your pod sees" hint="Please don’t use your real name.">
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={30} required />}
        </Field>
        <Field label="Away note (optional)" hint="If someone asks for support, this may be posted for you, marked as an automatic reply.">
          {(p) => <Textarea {...p} value={awayNote} onChange={(e) => setAwayNote(e.target.value)} maxLength={300} />}
        </Field>
      </Section>
      <Section
        title="Goal"
        busy={busy}
        onSubmit={() => (goal.goalCategory ? save({ goal }) : toast.error('Pick a goal first.'))}
      >
        <GoalFields value={goal} onChange={setGoal} />
      </Section>
      <Section title="Time" busy={busy} onSubmit={() => save({ timezone: time.timezone, availability: { start: time.start, end: time.end } })}>
        <TimeFields value={time} onChange={setTime} />
      </Section>
      <Reminders data={data} />
      <Appearance />
      {data.blocked.length > 0 && (
        <Section title="People you’ve blocked">
          {data.blocked.map((b) => (
            <div key={b.id} className="flex items-center justify-between">
              {b.name}
              <Button variant="outline" size="sm" onClick={() => run(() => api(`/api/blocks/${b.id}`, { method: 'DELETE' }))}>
                Unblock
              </Button>
            </div>
          ))}
        </Section>
      )}
      <Account data={data} />
    </div>
  );
}

function Appearance() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  return (
    <Section title="Appearance">
      <Field label="Theme">
        {(p) => (
          <Select {...p} value={mounted ? theme : 'system'} onChange={(e) => setTheme(e.target.value)}>
            <option value="system">Same as this device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </Select>
        )}
      </Field>
    </Section>
  );
}

function Reminders({ data }: { data: SettingsData }) {
  const { busy, run } = useAction();
  const [push, setPush] = useState<'unsupported' | 'off' | 'on'>('unsupported');
  useEffect(() => {
    if (!data.vapidKey || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    navigator.serviceWorker.getRegistration().then(async (r) => {
      if (r) setPush((await r.pushManager.getSubscription()) ? 'on' : 'off');
    });
  }, [data.vapidKey]);

  const toggle = (on: boolean) =>
    run(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (!on) {
        const old = await registration.pushManager.getSubscription();
        if (old) {
          await api('/api/push', { method: 'DELETE', body: { endpoint: old.endpoint } });
          await old.unsubscribe();
        }
        return setPush('off');
      }
      if ((await Notification.requestPermission()) !== 'granted') {
        toast.error('Your browser is blocking notifications. Allow them in its site settings.');
        return;
      }
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: data.vapidKey! });
      await api('/api/push', { method: 'POST', body: subscription.toJSON() });
      setPush('on');
    });

  const save = (body: object) => run(() => api('/api/profile', { method: 'PATCH', body }), 'Saved.');
  const possible = data.emailReminders || data.vapidKey;
  return (
    <Section title="Reminders">
      {!possible && <p className="text-ink-soft">This server isn’t set up to send reminders.</p>}
      {push !== 'unsupported' && (
        <label className="flex items-center justify-between gap-4">
          <span>
            <strong className="block">Notifications on this device</strong>
            <span className="text-ink-soft">When a podmate asks for support, and for your reminder.</span>
          </span>
          <Switch checked={push === 'on'} disabled={busy} onCheckedChange={toggle} />
        </label>
      )}
      {possible && (
        <>
          <label className="flex items-center justify-between gap-4">
            <span>
              <strong className="block">Daily reminder</strong>
              <span className="text-ink-soft">Only if you haven’t checked in.</span>
            </span>
            <Switch checked={data.remindersEnabled} disabled={busy} onCheckedChange={(remindersEnabled) => save({ remindersEnabled })} />
          </label>
          {data.remindersEnabled && (
            <Field label="Remind me after">
              {(p) => (
                <Select {...p} value={data.reminderHour} onChange={(e) => save({ reminderHour: Number(e.target.value) })}>
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
        </>
      )}
    </Section>
  );
}

function Account({ data }: { data: SettingsData }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Account">
      <p className="text-ink-soft">
        Signed in as <strong className="text-ink">{data.email}</strong>. Nobody else on PodLink can see this address.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => signOut({ redirectTo: '/' })}>
          Sign out
        </Button>
        <Dialog
          trigger={<Button variant="outline">{data.hasPassword ? 'Change password' : 'Set a password'}</Button>}
          title={data.hasPassword ? 'Change password' : 'Set a password'}
          description="This signs you out on your other devices."
          onOpenChange={() => setError('')}
        >
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const password = String(form.get('password'));
              submit(async () => {
                await api('/api/account/password', { method: 'POST', body: { current: form.get('current') ?? undefined, password } });
                await signIn('credentials', { email: data.email, password, redirectTo: '/settings' });
              });
            }}
          >
            {data.hasPassword && <Field label="Current password">{(p) => <Input {...p} name="current" type="password" autoComplete="current-password" required />}</Field>}
            <Field label="New password" hint="At least 10 characters.">
              {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" minLength={10} required />}
            </Field>
            <p role="alert" className="text-brand">{error}</p>
            <Button type="submit" busy={busy}>
              Save password
            </Button>
          </form>
        </Dialog>
        <a href="/api/account/export" download className={buttonStyles({ variant: 'outline' })}>
          Download my data
        </a>
        <Dialog
          trigger={<Button variant="danger">Delete account</Button>}
          title="Delete your account?"
          description="Your check-ins, notes, messages and toolkit are erased straight away. This can’t be undone."
          onOpenChange={() => setError('')}
        >
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              submit(async () => {
                await api('/api/account', { method: 'DELETE', body: Object.fromEntries(form) });
                await signOut({ redirectTo: '/' });
              });
            }}
          >
            {data.hasPassword ? (
              <Field label="Your password">{(p) => <Input {...p} name="password" type="password" autoComplete="current-password" required />}</Field>
            ) : (
              <Field label="Type “delete my account” to confirm">{(p) => <Input {...p} name="confirm" autoComplete="off" required />}</Field>
            )}
            <p role="alert" className="text-brand">{error}</p>
            <Button type="submit" busy={busy}>
              Delete everything
            </Button>
          </form>
        </Dialog>
      </div>
    </Section>
  );
}
