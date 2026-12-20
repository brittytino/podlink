// End-to-end tests for socket authentication: a real server, real socket.io clients, no database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { io as connect } from 'socket.io-client';

process.env.SOCKET_AUTH_SECRET = 'test-secret-test-secret-test-secret';
process.env.SOCKET_EMIT_SECRET = 'emit-secret';
process.env.NODE_ENV = 'test';

const { signSocketToken, verifySocketToken } = await import('../socket-auth.mjs');
const { httpServer, emitServer, io } = await import('../server.mjs');
const SECRET = process.env.SOCKET_AUTH_SECRET;

let port, emitPort;
before(async () => {
  await new Promise((r) => httpServer.listen(0, r));
  await new Promise((r) => emitServer.listen(0, '127.0.0.1', r));
  port = httpServer.address().port;
  emitPort = emitServer.address().port;
});
after(() => { io.close(); emitServer.close(); });

const token = (claims, opts) => signSocketToken(claims, SECRET, opts);
const alice = () => token({ sub: 'alice', username: 'alice', podId: 'pod-1' });
const mallory = () => token({ sub: 'mallory', username: 'mallory', podId: 'pod-2' });

function client(auth) {
  return connect(`http://127.0.0.1:${port}`, { auth, transports: ['websocket'], reconnection: false, forceNew: true });
}
const once = (s, ev, ms = 3000) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out waiting for ${ev}`)), ms);
    s.once(ev, (v) => { clearTimeout(t); resolve(v); });
  });
const settle = (ms = 150) => new Promise((r) => setTimeout(r, ms));

test('connection without a token is rejected', async () => {
  const s = client({});
  const err = await once(s, 'connect_error');
  assert.equal(err.message, 'unauthorized');
  s.close();
});

test('forged, wrong-secret, expired and malformed tokens are rejected', async () => {
  const bad = [
    signSocketToken({ sub: 'x', podId: 'pod-1' }, 'another-secret-another-secret-123'),
    token({ sub: 'x', podId: 'pod-1' }, { now: Date.now() - 3_600_000 }),
    'not.a.jwt',
  ];
  for (const t of bad) {
    const s = client({ token: t });
    assert.equal((await once(s, 'connect_error')).message, 'unauthorized');
    s.close();
  }
  assert.notEqual(verifySocketToken(alice(), SECRET), null);
  const header = Buffer.from('{"alg":"none"}').toString('base64url');
  const body = Buffer.from('{"sub":"alice","aud":"podlink-socket","exp":9999999999}').toString('base64url');
  assert.equal(verifySocketToken(`${header}.${body}.`, SECRET), null);
});

test('a member only receives messages for their own pod', async () => {
  const a = client({ token: alice() });
  const m = client({ token: mallory() });
  await Promise.all([once(a, 'connect'), once(m, 'connect')]);
  a.emit('join-pod', {});
  m.emit('join-pod', {});
  await settle();

  const seenByMallory = [];
  m.on('new-message', (x) => seenByMallory.push(x));
  const got = once(a, 'new-message');
  a.emit('send-message', { message: { id: 'm1', messageText: 'hello pod 1', createdAt: 'now' } });
  const msg = await got;
  await settle();
  assert.equal(msg.messageText, 'hello pod 1');
  assert.equal(seenByMallory.length, 0, 'other pod must not see the message');
  a.close();
  m.close();
});

test('a client cannot join another pod by asking, or impersonate another user', async () => {
  const a = client({ token: alice() });
  const m = client({ token: mallory() });
  await Promise.all([once(a, 'connect'), once(m, 'connect')]);
  a.emit('join-pod', {});
  await settle();

  m.emit('join-pod', { podId: 'pod-1', userId: 'alice', username: 'alice' });
  await settle();
  const seen = [];
  m.on('new-message', (x) => seen.push(x));
  a.emit('send-message', { message: { id: 'm2', messageText: 'private to pod 1' } });
  await settle();
  assert.equal(seen.length, 0, 'mallory must not receive pod-1 traffic');

  const heardByAlice = [];
  a.on('new-message', (x) => heardByAlice.push(x));
  m.emit('send-message', { podId: 'pod-1', userId: 'alice', username: 'alice', message: { id: 'evil', messageText: 'spoof' } });
  await settle();
  assert.equal(heardByAlice.filter((x) => x.id === 'evil').length, 0);
  a.close();
  m.close();
});

test('sender identity comes from the token, not the payload', async () => {
  const a = client({ token: alice() });
  await once(a, 'connect');
  a.emit('join-pod', {});
  await settle();
  const got = once(a, 'new-message');
  a.emit('send-message', { userId: 'someone-else', username: 'someone-else', message: { id: 'm3', messageText: 'x' } });
  const msg = await got;
  assert.equal(msg.userId, 'alice');
  assert.equal(msg.username, 'alice');
  a.close();
});

test('events from a socket that has not joined its pod are ignored', async () => {
  const a = client({ token: alice() });
  const b = client({ token: alice() });
  await Promise.all([once(a, 'connect'), once(b, 'connect')]);
  b.emit('join-pod', {});
  await settle();
  const seen = [];
  b.on('new-message', (x) => seen.push(x));
  a.emit('send-message', { message: { id: 'm4', messageText: 'not joined' } });
  await settle();
  assert.equal(seen.length, 0);
  a.close();
  b.close();
});

test('/emit requires the shared secret', async () => {
  const url = `http://127.0.0.1:${emitPort}/emit`;
  const body = JSON.stringify({ room: 'pod-1', event: 'ping', data: { ok: 1 } });
  assert.equal((await fetch(url, { method: 'POST', body })).status, 401);
  assert.equal((await fetch(url, { method: 'POST', body, headers: { 'x-emit-secret': 'nope' } })).status, 401);

  const a = client({ token: alice() });
  await once(a, 'connect');
  a.emit('join-pod', {});
  await settle();
  const got = once(a, 'ping');
  const ok = await fetch(url, { method: 'POST', body, headers: { 'x-emit-secret': 'emit-secret' } });
  assert.equal(ok.status, 200);
  assert.deepEqual(await got, { ok: 1 });
  a.close();
});

test('/emit rejects malformed bodies and oversized payloads', async () => {
  const url = `http://127.0.0.1:${emitPort}/emit`;
  const headers = { 'x-emit-secret': 'emit-secret' };
  assert.equal((await fetch(url, { method: 'POST', body: '{"room":1}', headers })).status, 400);
  assert.equal((await fetch(url, { method: 'POST', body: 'nope', headers })).status, 400);
  await assert.rejects(fetch(url, { method: 'POST', body: 'x'.repeat(200000), headers }));
});
