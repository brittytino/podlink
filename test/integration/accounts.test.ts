import { describe, expect, it } from 'vitest';
import { hashToken } from '@/lib/tokens';
import { Browser, db, newEmail, newMember, newPod, PASSWORD } from '../support/client';

describe('signing up and in', () => {
  it('creates an account that keeps only what it needs', async () => {
    const person = await newMember({ onboarded: false, timezone: 'Asia/Kolkata' });
    const saved = await db.user.findUniqueOrThrow({ where: { id: person.id } });
    expect(saved.password).toMatch(/^\$2[aby]\$/);
    expect(saved.timezone).toBe('Asia/Kolkata');
    expect(saved.displayName).toBe(saved.fullName);
    expect(saved.username).not.toContain(person.email.split('@')[0]);
  });

  it('refuses weak passwords, bad emails, people under 16 and repeats', async () => {
    const browser = new Browser();
    const good = { email: newEmail(), password: PASSWORD, ofAge: true };
    expect((await browser.post('/api/auth/register', { ...good, password: 'short' })).status).toBe(400);
    expect((await browser.post('/api/auth/register', { ...good, email: 'nope' })).status).toBe(400);
    expect((await browser.post('/api/auth/register', { ...good, ofAge: false })).status).toBe(400);
    expect((await browser.post('/api/auth/register', good)).status).toBe(200);
    expect((await browser.post('/api/auth/register', { ...good, email: good.email.toUpperCase() })).status).toBe(409);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const person = await newMember({ onboarded: false });
    expect(await new Browser().signIn(person.email, 'not the password')).toBe('credentials');
    expect(await new Browser().signIn(newEmail(), 'not the password')).toBe('credentials');
  });

  it('slows down password guessing', async () => {
    const person = await newMember({ onboarded: false });
    const attacker = new Browser();
    const answers = [];
    for (let i = 0; i < 12; i += 1) answers.push(await attacker.signIn(person.email, `guess number ${i}`));
    expect(answers.at(-1)).toBe('rate_limited');
    // The real owner, somewhere else, is not locked out
    expect(await new Browser().signIn(person.email, PASSWORD)).toBeNull();
  });

  it('turns signed-out visitors away', async () => {
    const stranger = new Browser();
    const page = await stranger.get('/dashboard');
    expect(page.status).toBe(307);
    expect(page.headers.get('location')).toContain('/login?next=%2Fdashboard');
    for (const path of ['/api/pod', '/api/messages', '/api/check-ins', '/api/account/export', '/api/realtime', '/api/notifications']) {
      expect((await stranger.get(path)).status, path).toBe(401);
    }
  });

  it('refuses requests sent from other sites', async () => {
    const person = await newMember({ onboarded: false });
    const answer = await person.request('POST', '/api/toolkit', { title: 'x' }, { Origin: 'https://evil.example' });
    expect(answer.status).toBe(403);
  });

  it('ignores session changes made up by the browser', async () => {
    const [mallory, victim] = [await newMember(), await newMember()];
    const { data } = await mallory.get('/api/auth/csrf');
    await mallory.post('/api/auth/session', {
      csrfToken: data.csrfToken,
      data: { id: victim.id, user: { id: victim.id, email: victim.email }, sessionVersion: 0 },
    });
    expect((await mallory.get('/api/auth/session')).data.user.id).toBe(mallory.id);
  });
});

describe('passwords', () => {
  it('resets with a one-time link and signs out other devices', async () => {
    const person = await newMember({ onboarded: false });
    await db.user.update({
      where: { id: person.id },
      data: { passwordResetHash: hashToken('a-reset-token'), passwordResetExpiry: new Date(Date.now() + 60_000) },
    });
    const browser = new Browser();
    const body = { token: 'a-reset-token', password: 'a brand new password' };
    expect((await browser.post('/api/auth/reset-password', { ...body, token: 'wrong' })).status).toBe(400);
    expect((await browser.post('/api/auth/reset-password', body)).status).toBe(200);
    expect((await browser.post('/api/auth/reset-password', body)).status).toBe(400);
    expect((await person.get('/api/check-ins')).status).toBe(401);
    expect(await browser.signIn(person.email, 'a brand new password')).toBeNull();
  });

  it('does not accept an expired link', async () => {
    const person = await newMember({ onboarded: false });
    await db.user.update({
      where: { id: person.id },
      data: { passwordResetHash: hashToken('old-token'), passwordResetExpiry: new Date(Date.now() - 1) },
    });
    expect((await new Browser().post('/api/auth/reset-password', { token: 'old-token', password: PASSWORD })).status).toBe(400);
  });

  it('needs the current password to change it', async () => {
    const person = await newMember({ onboarded: false });
    expect((await person.post('/api/account/password', { current: 'wrong', password: 'something else' })).status).toBe(403);
    expect((await person.post('/api/account/password', { current: PASSWORD, password: 'something else' })).status).toBe(200);
    expect((await person.get('/api/check-ins')).status).toBe(401);
  });
});

describe('your data', () => {
  it('exports everything of yours, no secrets, and nothing of anyone else’s', async () => {
    const { people: [ana, ben] } = await newPod(2);
    await ana.post('/api/messages', { text: 'from ana' });
    await ben.post('/api/messages', { text: 'from ben' });
    await ana.post('/api/check-ins', { onTrack: true, mood: 4, note: 'private thought' });
    const { data, headers } = await ana.get('/api/account/export');
    expect(headers.get('content-disposition')).toContain('attachment');
    expect(data.messages.map((m: { text: string }) => m.text)).toEqual(['from ana']);
    expect(data.checkIns[0].note).toBe('private thought');
    expect(JSON.stringify(data)).not.toMatch(/\$2[aby]\$|from ben|password/i);
  });

  it('deletes the account and everything in it', async () => {
    const { people: [ana, ben], podId } = await newPod(2);
    await ana.post('/api/messages', { text: 'goodbye' });
    await ana.post('/api/check-ins', { onTrack: true });
    expect((await ana.delete('/api/account', { password: 'wrong' })).status).toBe(403);
    expect((await ana.delete('/api/account', { password: PASSWORD })).status).toBe(200);
    expect(await db.user.count({ where: { id: ana.id } })).toBe(0);
    expect(await db.podMessage.count({ where: { userId: ana.id } })).toBe(0);
    expect((await ana.get('/api/pod')).status).toBe(401);
    // The pod carries on, and someone runs it
    expect((await db.pod.findUniqueOrThrow({ where: { id: podId } })).ownerId).toBe(ben.id);
    expect((await ben.delete('/api/account', { password: PASSWORD })).status).toBe(200);
    expect(await db.pod.count({ where: { id: podId } })).toBe(0);
  });
});
