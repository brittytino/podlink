import { io, type Socket } from 'socket.io-client';
import { afterEach, describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { Browser, db, newMember, newPod, type Person } from '../support/client';

const sockets: Socket[] = [];
afterEach(() => sockets.splice(0).forEach((s) => s.close()));

async function listen(person: Person) {
  const { data } = await person.get('/api/realtime');
  const socket = io(data.url, { auth: { token: data.token }, transports: ['websocket'], forceNew: true });
  sockets.push(socket);
  await new Promise((resolve, reject) => {
    socket.once('presence', resolve);
    socket.once('connect_error', reject);
  });
  return socket;
}
const next = <T,>(socket: Socket, event: string) =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ${event}`)), 4000);
    socket.once(event, (value: T) => {
      clearTimeout(timer);
      resolve(value);
    });
  });
const pause = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const picture = async () =>
  new Blob([
    new Uint8Array(
      await sharp({ create: { width: 40, height: 30, channels: 3, background: '#c33' } })
        .withExif({ IFD0: { Copyright: 'secret place' } })
        .jpeg()
        .toBuffer(),
    ),
  ]);

describe('pod privacy', () => {
  it('shows members only a display name, and strangers nothing', async () => {
    const { people: [ana, ben] } = await newPod(2);
    const outsider = await newMember();
    const { data } = await ana.get('/api/pod');
    expect(data.members).toHaveLength(2);
    const text = JSON.stringify(data);
    expect(text).not.toContain(ben.email);
    expect(text).not.toMatch(/username|fullName|email|timezone|password/i);
    expect((await outsider.get('/api/pod')).data.code).toBe('no_pod');
  });

  it('takes the author and pod from the session, whatever the body says', async () => {
    const { people: [ana, ben], podId } = await newPod(2);
    const { people: [mallory], podId: otherPod } = await newPod(1);
    const sent = await mallory.post('/api/messages', { text: 'spoof', userId: ana.id, podId, author: { id: ana.id } });
    expect(sent.data.message.author.id).toBe(mallory.id);
    expect((await db.podMessage.findUniqueOrThrow({ where: { id: sent.data.message.id } })).podId).toBe(otherPod);
    expect((await ben.get(`/api/messages?podId=${otherPod}`)).data.messages).toEqual([]);
  });

  it('keeps other pods’ messages, reactions, alerts and pictures out of reach', async () => {
    const { people: [ana] } = await newPod(1);
    const { people: [mallory] } = await newPod(1);
    const { data: { message } } = await ana.post('/api/messages', { text: 'just for us' });
    expect((await mallory.post(`/api/messages/${message.id}/reactions`, { emoji: '👍' })).status).toBe(404);
    expect((await mallory.post(`/api/messages/${message.id}/report`)).status).toBe(404);
    expect((await mallory.delete(`/api/messages/${message.id}`)).status).toBe(404);
    expect((await mallory.get(`/api/messages?before=${message.id}`)).data.messages).toEqual([]);
    const { data: { alert } } = await ana.post('/api/alerts', {});
    expect((await mallory.post(`/api/alerts/${alert.id}/resolve`)).status).toBe(404);

    const form = new FormData();
    form.set('file', await picture(), 'photo.jpg');
    const { data: { imageUrl } } = await ana.post('/api/uploads', form);
    expect((await ana.get(imageUrl)).status).toBe(200);
    expect((await mallory.get(imageUrl)).status).toBe(404);
    expect((await new Browser().get(imageUrl)).status).toBe(401);
    expect((await mallory.post('/api/messages', { imageUrl })).status).toBe(400);
  });

  it('strips hidden data from pictures and refuses anything that is not one', async () => {
    const { people: [ana] } = await newPod(1);
    const form = new FormData();
    form.set('file', await picture(), 'photo.jpg');
    const { data } = await ana.post('/api/uploads', form);
    const raw = await fetch(`http://localhost:3100${data.imageUrl}`, { headers: { cookie: (ana as any).cookies && [...(ana as any).cookies].map(([k, v]: string[]) => `${k}=${v}`).join('; ') } });
    const image = await sharp(Buffer.from(await raw.arrayBuffer())).metadata();
    expect(image.format).toBe('webp');
    expect(image.exif).toBeUndefined();
    const bad = new FormData();
    bad.set('file', new Blob(['<svg onload=alert(1)>']), 'x.png');
    expect((await ana.post('/api/uploads', bad)).status).toBe(400);
  });
});

describe('chat', () => {
  it('returns the newest messages first page, then older ones', async () => {
    const { people: [ana], podId } = await newPod(1);
    await db.podMessage.createMany({
      data: Array.from({ length: 95 }, (_, i) => ({
        podId, userId: ana.id, messageText: `m${i}`, createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, i)),
      })),
    });
    const one = (await ana.get('/api/messages')).data;
    expect(one.messages.at(-1).text).toBe('m94');
    expect(one.messages).toHaveLength(40);
    const two = (await ana.get(`/api/messages?before=${one.messages[0].id}`)).data;
    const three = (await ana.get(`/api/messages?before=${two.messages[0].id}`)).data;
    expect(three.hasMore).toBe(false);
    expect([...three.messages, ...two.messages, ...one.messages].map((m: any) => m.text)).toEqual(
      Array.from({ length: 95 }, (_, i) => `m${i}`),
    );
  });

  it('delivers live to the pod and to nobody else', async () => {
    const { people: [ana, ben] } = await newPod(2);
    const { people: [mallory] } = await newPod(1);
    const [b, m] = await Promise.all([listen(ben), listen(mallory)]);
    const overheard: unknown[] = [];
    m.onAny((event, data) => overheard.push([event, data]));
    const heard = next<{ text: string; author: { id: string } }>(b, 'message:new');
    await ana.post('/api/messages', { text: 'hello live' });
    expect(await heard).toMatchObject({ text: 'hello live', author: { id: ana.id } });
    const typing = next(b, 'typing');
    (await listen(ana)).emit('typing');
    expect(await typing).toMatchObject({ userId: ana.id });
    expect(overheard).toEqual([]);
  });

  it('stops delivering the moment someone leaves', async () => {
    const { people: [ana, ben] } = await newPod(2);
    const b = await listen(ben);
    const heard: unknown[] = [];
    b.on('message:new', (x) => heard.push(x));
    expect((await ben.post('/api/pod/leave')).status).toBe(200);
    await ana.post('/api/messages', { text: 'after ben left' });
    await pause();
    expect(heard).toEqual([]);
    expect((await ben.get('/api/messages')).status).toBe(409);
  });

  it('reacts, un-reacts, and only with emoji', async () => {
    const { people: [ana, ben] } = await newPod(2);
    const { data: { message } } = await ana.post('/api/messages', { text: 'day 1' });
    const path = `/api/messages/${message.id}/reactions`;
    expect((await ben.post(path, { emoji: '👏🏽' })).data.reactions).toEqual([{ emoji: '👏🏽', userIds: [ben.id] }]);
    expect((await ben.post(path, { emoji: '👏🏽' })).data.reactions).toEqual([]);
    expect((await ben.post(path, { emoji: 'loser' })).status).toBe(400);
  });

  it('erases a deleted message for good', async () => {
    const { people: [ana, ben] } = await newPod(2);
    const { data: { message } } = await ana.post('/api/messages', { text: 'too personal' });
    expect((await ben.delete(`/api/messages/${message.id}`)).status).toBe(404);
    expect((await ana.delete(`/api/messages/${message.id}`)).status).toBe(200);
    expect((await db.podMessage.findUniqueOrThrow({ where: { id: message.id } })).messageText).toBe('');
    expect((await ben.get('/api/messages')).data.messages.at(-1)).toMatchObject({ deleted: true, text: '' });
  });

  it('blocks slurs, allows plain talk, and offers help only to the person who may need it', async () => {
    const { people: [ana, ben] } = await newPod(2);
    expect((await ana.post('/api/messages', { text: 'you f@ggot' })).status).toBe(422);
    expect((await ana.post('/api/messages', { text: 'I watched porn again, shit' })).data.showHelp).toBe(false);
    const b = await listen(ben);
    const heard = next<object>(b, 'message:new');
    expect((await ana.post('/api/messages', { text: 'I want to die' })).data.showHelp).toBe(true);
    expect(await heard).not.toHaveProperty('showHelp');
  });

  it('hides a blocked person’s messages from the blocker only', async () => {
    const { people: [ana, ben, cal] } = await newPod(3);
    await ben.post('/api/messages', { text: 'unkind' });
    expect((await ana.put(`/api/blocks/${ben.id}`)).status).toBe(200);
    expect((await ana.get('/api/messages')).data.messages).toEqual([]);
    expect((await cal.get('/api/messages')).data.messages).toHaveLength(1);
    expect((await ana.get('/api/notifications')).data.unread).toBe(0);
    await ana.delete(`/api/blocks/${ben.id}`);
    expect((await ana.get('/api/messages')).data.messages).toHaveLength(1);
  });

  it('counts unread messages from others until the chat is opened', async () => {
    const { people: [ana, ben] } = await newPod(2);
    await ana.post('/api/messages', { text: 'one' });
    await ana.post('/api/messages', { text: 'two' });
    expect((await ben.get('/api/notifications')).data.unread).toBe(2);
    expect((await ana.get('/api/notifications')).data.unread).toBe(0);
    await ben.get('/api/messages');
    expect((await ben.get('/api/notifications')).data.unread).toBe(0);
  });
});

describe('asking for support', () => {
  it('tells the pod, posts one labelled away note, and lets only the asker close it', async () => {
    const { people: [ana, ben, cal] } = await newPod(3);
    await cal.patch('/api/profile', { awayNote: 'At work until six, but I am with you.' });
    const b = await listen(ben);
    const alerted = next<{ author: { id: string } }>(b, 'alert:new');
    const { data } = await ana.post('/api/alerts', { message: 'Strong craving' });
    expect((await alerted).author.id).toBe(ana.id);
    await expect.poll(async () => (await ana.get('/api/messages')).data.messages.length).toBe(2);
    expect((await ana.get('/api/messages')).data.messages[1]).toMatchObject({
      autoReply: true, supportReply: true, author: { id: cal.id }, text: 'At work until six, but I am with you.',
    });
    expect((await ana.post('/api/alerts', {})).data).toMatchObject({ alreadyOpen: true, alert: { id: data.alert.id } });

    await ben.post('/api/messages', { text: 'I am here. Want to talk?', alertId: data.alert.id });
    expect(await db.achievement.count({ where: { userId: ben.id, badgeType: 'INSTANT_RESPONDER' } })).toBe(1);
    expect((await ben.post(`/api/alerts/${data.alert.id}/resolve`)).status).toBe(404);
    expect((await ana.post(`/api/alerts/${data.alert.id}/resolve`)).status).toBe(200);
    expect((await ben.get('/api/pod')).data.alerts).toEqual([]);
  });
});

describe('joining and leaving', () => {
  it('matches people with the same goal, and brings strangers in the same room at the same time', async () => {
    const people = await Promise.all(Array.from({ length: 4 }, () => newMember({ goalCategory: 'build_cold_showers' })));
    const joined = await Promise.all(people.map((p) => p.post('/api/pod/join', { how: 'match' })));
    expect(joined.map((j) => j.status)).toEqual([200, 200, 200, 200]);
    expect(new Set(joined.map((j) => j.data.podId)).size).toBe(1);
  });

  it('never fills a pod past its size, even in a rush', async () => {
    const people = await Promise.all(Array.from({ length: 7 }, () => newMember({ goalCategory: 'quit_nail_biting' })));
    await Promise.all(people.map((p) => p.post('/api/pod/join', { how: 'match' })));
    const pods = await db.pod.findMany({ where: { goalCategory: 'quit_nail_biting' }, include: { members: true } });
    expect(Math.max(...pods.map((p) => p.members.length))).toBeLessThanOrEqual(5);
    expect(pods.reduce((sum, p) => sum + p.members.length, 0)).toBe(7);
  });

  it('never matches people who blocked each other', async () => {
    const { people: [ana, ben] } = await newPod(2, { goalCategory: 'build_prayer' });
    await ana.put(`/api/blocks/${ben.id}`);
    const a = await ana.post('/api/pod/join', { how: 'match' });
    const b = await ben.post('/api/pod/join', { how: 'match' });
    expect(a.data.podId).not.toBe(b.data.podId);
  });

  it('holds private pods to their limit and lets the owner change the code or remove someone', async () => {
    const [ana, ben, cal] = await Promise.all([newMember(), newMember(), newMember()]);
    await ana.post('/api/pod/join', { how: 'create', name: 'Two of us', maxMembers: 2 });
    const code = (await ana.get('/api/pod')).data.inviteCode;
    expect((await ben.post('/api/pod/join', { how: 'code', code: code.toLowerCase() })).status).toBe(200);
    expect((await cal.post('/api/pod/join', { how: 'code', code })).status).toBe(409);
    expect((await ben.post('/api/pod/invite')).status).toBe(403);
    expect((await ben.delete(`/api/pod/members/${ana.id}`)).status).toBe(403);
    expect((await ana.delete(`/api/pod/members/${ben.id}`)).status).toBe(200);
    expect((await ben.post('/api/pod/join', { how: 'code', code })).status).toBe(404);
    expect((await ben.get('/api/pod')).status).toBe(409);
  });

  it('says the companion is not available when no AI is set up', async () => {
    const ana = await newMember();
    expect((await ana.post('/api/pod/join', { how: 'companion' })).status).toBe(409);
  });
});

describe('moderation', () => {
  it('queues reports for admins and nobody else, and can suspend', async () => {
    const { people: [ana, ben] } = await newPod(2);
    const { data: { message } } = await ben.post('/api/messages', { text: 'buy my miracle cure' });
    expect((await ben.post(`/api/messages/${message.id}/report`)).status).toBe(400);
    expect((await ana.post(`/api/messages/${message.id}/report`, { reason: 'scam' })).status).toBe(200);
    const report = await db.messageReport.findFirstOrThrow({ where: { messageId: message.id } });
    expect((await ana.post(`/api/admin/reports/${report.id}`, { action: 'suspend' })).status).toBe(404);

    const admin = await newMember();
    await db.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
    expect((await admin.post(`/api/admin/reports/${report.id}`, { action: 'suspend' })).status).toBe(200);
    expect((await ana.get('/api/messages')).data.messages.at(-1)).toMatchObject({ deleted: true, text: '' });
    expect((await ben.get('/api/check-ins')).status).toBe(401);
    expect(await new Browser().signIn(ben.email, 'correct horse battery')).toBe('suspended');
    expect((await admin.delete(`/api/admin/members/${ben.id}`)).status).toBe(200);
    expect(await new Browser().signIn(ben.email, 'correct horse battery')).toBeNull();
  });

  it('can’t be promoted from the outside', async () => {
    const ana = await newMember();
    await ana.patch('/api/profile', { role: 'ADMIN', email: 'x@example.com', displayName: 'Ana' });
    const saved = await db.user.findUniqueOrThrow({ where: { id: ana.id } });
    expect(saved).toMatchObject({ role: 'MEMBER', email: ana.email, displayName: 'Ana' });
  });
});
