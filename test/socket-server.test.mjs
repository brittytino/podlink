// The realtime server on its own: real server, real clients, no database.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';

process.env.SOCKET_AUTH_SECRET = 'test-secret-test-secret-test-secret';
process.env.NODE_ENV = 'test';

const { resolveSecrets, signSocketToken, verifySocketToken } = await import('../socket-auth.mjs');
const { httpServer, emitServer, io } = await import('../server.mjs');
const { tokenSecret, emitSecret } = resolveSecrets();

let port;
let emitUrl;
before(async () => {
  await new Promise((r) => httpServer.listen(0, r));
  await new Promise((r) => emitServer.listen(0, '127.0.0.1', r));
  port = httpServer.address().port;
  emitUrl = `http://127.0.0.1:${emitServer.address().port}/emit`;
});
after(() => {
  io.close();
  emitServer.close();
});

const token = (claims, options) => signSocketToken(claims, tokenSecret, options);
const alice = { sub: 'alice', name: 'Alice', podId: 'one' };
const ben = { sub: 'ben', name: 'Ben', podId: 'one' };
const mallory = { sub: 'mallory', name: 'Mallory', podId: 'two' };

const raw = (auth) =>
  connect(`http://127.0.0.1:${port}`, { auth, transports: ['websocket'], reconnection: false, forceNew: true });
const once = (socket, event, ms = 3000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out waiting for ${event}`)), ms);
    socket.once(event, (value) => {
      clearTimeout(timer);
      resolve(value);
    });
  });
const pause = (ms = 150) => new Promise((r) => setTimeout(r, ms));

/** Connects, waits until the server has placed it in its pod, and closes it when the test ends. */
async function join(t, claims) {
  const socket = raw({ token: token(claims) });
  t.after(() => socket.close());
  await once(socket, claims.podId ? 'presence' : 'connect');
  return socket;
}
const record = (socket) => {
  const heard = [];
  socket.onAny((event, data) => heard.push([event, data]));
  return heard;
};
const emit = (body, headers = { 'x-emit-secret': emitSecret }) =>
  fetch(emitUrl, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('refuses connections without a valid token', async () => {
  const unsigned = [
    Buffer.from('{"alg":"none"}').toString('base64url'),
    Buffer.from('{"sub":"alice","aud":"podlink-socket","exp":9999999999}').toString('base64url'),
    '',
  ].join('.');
  const bad = [
    undefined,
    'not.a.jwt',
    unsigned,
    signSocketToken(alice, 'another-secret-another-secret-123'),
    token(alice, { now: Date.now() - 3_600_000 }),
  ];
  for (const value of bad) {
    const socket = raw({ token: value });
    assert.equal((await once(socket, 'connect_error')).message, 'unauthorized');
    socket.close();
  }
  assert.equal(verifySocketToken(token(alice), tokenSecret).sub, 'alice');
});

test('delivers a pod’s events to that pod only', async (t) => {
  const a = await join(t, alice);
  const m = record(await join(t, mallory));
  const heard = once(a, 'message:new');
  assert.equal((await emit({ room: 'pod-one', event: 'message:new', data: { text: 'hi' } })).status, 200);
  assert.deepEqual(await heard, { text: 'hi' });
  await pause();
  assert.deepEqual(m, []);
});

test('browsers can’t send messages, alerts or anything else on their own', async (t) => {
  const a = record(await join(t, alice));
  const b = await join(t, ben);
  await pause(); // Alice hears Ben arrive
  a.length = 0;
  for (const event of ['message:new', 'send-message', 'message:deleted', 'alert:new', 'alert-resolved', 'join-pod']) {
    b.emit(event, { podId: 'one', userId: 'alice', message: { text: 'forged' } });
  }
  await pause();
  assert.deepEqual(a, []);
});

test('typing carries the name from the token and stays in the pod', async (t) => {
  const a = await join(t, alice);
  const b = await join(t, ben);
  const m = record(await join(t, mallory));
  const heard = once(a, 'typing');
  b.emit('typing', { userId: 'mallory', name: 'Someone else' });
  assert.deepEqual(await heard, { userId: 'ben', name: 'Ben' });
  await pause();
  assert.deepEqual(m, []);
});

test('someone stays online until their last tab closes', async (t) => {
  const a = await join(t, alice);
  const first = await join(t, ben);
  const second = await join(t, ben);
  let latest = null;
  a.on('presence', ({ userIds }) => (latest = userIds.sort()));
  first.close();
  await pause();
  assert.deepEqual(latest, ['alice', 'ben']);
  second.close();
  await pause();
  assert.deepEqual(latest, ['alice']);
});

test('moving someone to another pod takes effect in every open tab at once', async (t) => {
  const tabs = [await join(t, alice), await join(t, alice)];
  const heard = tabs.map(record);
  await Promise.all([once(tabs[0], 'pod:changed'), emit({ sync: { userId: 'alice', podId: 'three' } })]);
  await pause();
  heard.forEach((h) => (h.length = 0));
  await emit({ room: 'pod-one', event: 'message:new', data: 'old pod' });
  await emit({ room: 'pod-three', event: 'message:new', data: 'new pod' });
  await pause();
  assert.deepEqual(heard, [[['message:new', 'new pod']], [['message:new', 'new pod']]]);

  await emit({ sync: { userId: 'alice', podId: null } });
  await pause();
  heard.forEach((h) => (h.length = 0));
  await emit({ room: 'pod-three', event: 'message:new', data: 'after leaving' });
  await pause();
  assert.deepEqual(heard, [[], []]);
});

test('/emit needs the secret and a sensible body', async () => {
  const good = { room: 'pod-one', event: 'ping', data: 1 };
  assert.equal((await emit(good, {})).status, 401);
  assert.equal((await emit(good, { 'x-emit-secret': 'nope' })).status, 401);
  assert.equal((await emit(good)).status, 200);
  assert.equal((await emit('{"room":1}')).status, 400);
  assert.equal((await emit('nope')).status, 400);
  assert.equal((await emit({ sync: { userId: 5 } })).status, 400);
  await assert.rejects(emit('x'.repeat(200_000)));
});
