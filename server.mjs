// The realtime server. It relays, and decides nothing: every message, reaction and alert is checked
// and saved by the Next.js API first, then sent here through /emit. Browsers can only listen, say that
// they are typing, and be seen as online.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Server } from 'socket.io';
import { resolveSecrets, secretsMatch, verifySocketToken } from './socket-auth.mjs';

const isProduction = process.env.NODE_ENV === 'production';
const { tokenSecret, emitSecret } = resolveSecrets();
if (!tokenSecret) {
  console.error('Set NEXTAUTH_SECRET (or SOCKET_AUTH_SECRET) so the realtime server can check who is connecting.');
  if (isProduction) process.exit(1);
}

const originOf = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
};
const allowedOrigins = [process.env.NEXTAUTH_URL, ...(process.env.SOCKET_ALLOWED_ORIGINS ?? '').split(',')]
  .map((url) => originOf(url?.trim()))
  .filter(Boolean);

const httpServer = createServer((req, res) => {
  const healthy = req.url === '/healthz';
  res.writeHead(healthy ? 200 : 404, { 'Content-Type': 'text/plain' });
  res.end(healthy ? 'ok' : 'Not found');
});

const io = new Server(httpServer, {
  // Access is decided by the token, not the origin. This only tells browsers what to allow.
  cors: { origin: isProduction ? allowedOrigins : true },
  serveClient: false,
  maxHttpBufferSize: 10_000,
});

const podRoom = (podId) => `pod-${podId}`;
const userRoom = (userId) => `user-${userId}`;

io.use((socket, next) => {
  const claims = verifySocketToken(socket.handshake.auth?.token, tokenSecret);
  if (!claims) return next(new Error('unauthorized'));
  socket.data = { userId: claims.sub, name: String(claims.name ?? 'Member').slice(0, 80), podId: claims.podId ?? null };
  next();
});

/** Everyone in a pod with at least one open tab. */
async function online(podId) {
  const sockets = await io.in(podRoom(podId)).fetchSockets();
  return [...new Set(sockets.map((s) => s.data.userId))];
}

async function announce(podId) {
  io.to(podRoom(podId)).emit('presence', { userIds: await online(podId) });
}

io.on('connection', async (socket) => {
  const { userId, podId } = socket.data;
  socket.join(userRoom(userId));
  if (podId) {
    socket.join(podRoom(podId));
    await announce(podId);
  }

  let lastTyping = 0;
  socket.on('typing', () => {
    const now = Date.now();
    if (!socket.data.podId || now - lastTyping < 1000) return;
    lastTyping = now;
    socket.to(podRoom(socket.data.podId)).emit('typing', { userId, name: socket.data.name });
  });

  socket.on('disconnect', () => {
    if (socket.data.podId) announce(socket.data.podId).catch(() => {});
  });
});

/** Moves every open tab of a member to the pod they are in now, and out of the one they left. */
async function syncMember({ userId, podId }) {
  if (typeof userId !== 'string' || !(podId === null || typeof podId === 'string')) throw new Error('bad shape');
  const left = new Set();
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.userId !== userId || socket.data.podId === podId) continue;
    if (socket.data.podId) {
      left.add(socket.data.podId);
      socket.leave(podRoom(socket.data.podId));
    }
    socket.data.podId = podId;
    if (podId) socket.join(podRoom(podId));
    socket.emit('pod:changed', {});
  }
  await Promise.all([...left, ...(podId ? [podId] : [])].map(announce));
}

// Where the API sends events. It listens on localhost and needs a secret derived from NEXTAUTH_SECRET.
const MAX_EMIT_BODY = 64 * 1024;

const emitServer = createServer((req, res) => {
  const reply = (code, body) => {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST' || req.url !== '/emit') return reply(404, { error: 'Not found' });
  if (!secretsMatch(req.headers['x-emit-secret'], emitSecret)) return reply(401, { error: 'Unauthorized' });

  const chunks = [];
  let size = 0;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > MAX_EMIT_BODY) req.destroy();
    else chunks.push(chunk);
  });
  req.on('end', async () => {
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString());
      if (body.sync) {
        await syncMember(body.sync);
      } else {
        const { room, event, data } = body;
        if (typeof room !== 'string' || typeof event !== 'string' || !room || !event) throw new Error('bad shape');
        io.to(room).emit(event, data);
      }
      reply(200, { ok: true });
    } catch {
      reply(400, { error: 'Invalid request' });
    }
  });
});

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.SOCKET_PORT) || 3001;
  const emitPort = Number(process.env.SOCKET_EMIT_PORT) || 3002;
  const emitHost = process.env.SOCKET_EMIT_HOST || '127.0.0.1';
  httpServer.listen(port, () => console.log(`Realtime server on port ${port}`));
  emitServer.listen(emitPort, emitHost, () => console.log(`Accepting events on ${emitHost}:${emitPort}`));

  const stop = () => {
    io.close();
    emitServer.close();
    setTimeout(() => process.exit(0), 1000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

export { emitServer, httpServer, io };
