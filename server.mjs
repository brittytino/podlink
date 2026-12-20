import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createHttpServer } from 'http';
import { pathToFileURL } from 'node:url';
import { verifySocketToken, secretsMatch, resolveSecrets } from './socket-auth.mjs';

const httpServer = createServer();

// Enhanced CORS configuration for mobile devices
// Allow all origins in development, specific origins in production
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? [
      process.env.NEXTAUTH_URL || 'https://podlink-chi.vercel.app',
      process.env.NEXT_PUBLIC_SOCKET_URL || 'https://podlink-chi.vercel.app',
    ].filter(Boolean)
  : [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://192.168.0.0/16', // Allow local network for mobile testing
      'http://10.0.0.0/8',
      /^https?:\/\/.*\.vercel\.app$/, // Vercel preview URLs
    ];

const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) {
        return callback(null, true);
      }
      
      // Check if origin matches allowed origins
      const isAllowed = allowedOrigins.some((allowedOrigin) => {
        if (typeof allowedOrigin === 'string') {
          return origin === allowedOrigin || origin.startsWith(allowedOrigin);
        }
        if (allowedOrigin instanceof RegExp) {
          return allowedOrigin.test(origin);
        }
        return false;
      });
      
      if (isAllowed) {
        callback(null, true);
      } else {
        // In development, log but allow
        if (process.env.NODE_ENV !== 'production') {
          console.log(`⚠️  Allowing origin (dev): ${origin}`);
          callback(null, true);
        } else {
          console.log(`❌ Blocked origin: ${origin}`);
          callback(new Error('Not allowed by CORS'));
        }
      }
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
  // Enable polling for mobile devices with poor WebSocket support
  transports: ['websocket', 'polling'],
  // Connection timeout
  pingTimeout: 60000,
  pingInterval: 25000,
});

const onlineUsers = new Map();

const { tokenSecret, emitSecret } = resolveSecrets();
const isProduction = process.env.NODE_ENV === 'production';
if (!tokenSecret) {
  if (isProduction) {
    console.error('SOCKET_AUTH_SECRET (or AUTH_SECRET / NEXTAUTH_SECRET) must be set. Refusing to start without socket authentication.');
    process.exit(1);
  }
  console.warn('No socket auth secret configured: every connection will be rejected. Set SOCKET_AUTH_SECRET or NEXTAUTH_SECRET.');
}

// Reject any connection that does not carry a valid token minted by the app for a logged-in member.
io.use((socket, next) => {
  const claims = verifySocketToken(socket.handshake.auth?.token, tokenSecret);
  if (!claims) return next(new Error('unauthorized'));
  socket.data.user = { id: claims.sub, username: claims.username || 'member', podId: claims.podId || null };
  next();
});

const str = (v, max = 200) => (typeof v === 'string' ? v.slice(0, max) : undefined);

io.on('connection', (socket) => {
  const { id: userId, username, podId } = socket.data.user;
  const inPod = () => podId && socket.rooms.has(podId);

  // Members are only ever placed in rooms they own. Any userId / podId the client sends is ignored.
  socket.join(`user-${userId}`);

  socket.on('join-user-room', () => socket.join(`user-${userId}`));

  socket.on('join-pod', () => {
    if (!podId) return socket.emit('socket-error', { code: 'no-pod' });
    socket.join(podId);
    onlineUsers.set(userId, { socketId: socket.id, podId, username });

    const podOnlineUsers = Array.from(onlineUsers.entries())
      .filter(([, data]) => data.podId === podId)
      .map(([id]) => id);

    socket.emit('online-users', { userIds: podOnlineUsers });
    socket.to(podId).emit('user-online', { userId, username });
  });

  socket.on('send-message', ({ message, displayName, avatarUrl } = {}) => {
    if (!inPod() || !message || typeof message !== 'object') return;
    io.to(podId).emit('new-message', {
      id: message.id,
      messageText: str(message.messageText, 5000),
      userId,
      username,
      displayName: str(displayName, 80) || username,
      avatarUrl: str(avatarUrl, 500),
      createdAt: message.createdAt,
      isCrisisResponse: Boolean(message.isCrisisResponse),
    });
  });

  socket.on('crisis-alert', ({ alert } = {}) => {
    if (!inPod() || !alert || typeof alert !== 'object') return;
    socket.to(podId).emit('crisis-alert-received', {
      alertId: alert.id,
      userId,
      username,
      message: str(alert.message, 2000),
      createdAt: alert.createdAt,
    });
  });

  socket.on('typing', () => {
    if (inPod()) socket.to(podId).emit('user-typing', { username });
  });

  socket.on('stop-typing', () => {
    if (inPod()) socket.to(podId).emit('user-stop-typing');
  });

  socket.on('alert-resolved', ({ alertId } = {}) => {
    if (inPod()) io.to(podId).emit('alert-resolved', { alertId });
  });

  socket.on('message-reaction', ({ messageId, reactions } = {}) => {
    if (inPod()) io.to(podId).emit('message-reaction', { messageId, reactions });
  });

  socket.on('message-deleted', ({ messageId } = {}) => {
    if (inPod()) io.to(podId).emit('message-deleted', { messageId });
  });

  socket.on('disconnect', () => {
    const entry = onlineUsers.get(userId);
    if (entry && entry.socketId === socket.id) {
      onlineUsers.delete(userId);
      io.to(entry.podId).emit('user-offline', { userId, username });
    }
  });
});

// Internal endpoint the Next.js API routes use to broadcast. Requires a shared secret and listens on
// localhost by default, so it is not reachable from the internet.
const MAX_EMIT_BODY = 64 * 1024;
const emitServer = createHttpServer((req, res) => {
  const reply = (code, body) => {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST' || req.url !== '/emit') return reply(404, { error: 'Not found' });
  if (!emitSecret) {
    if (isProduction) return reply(503, { error: 'Emit endpoint disabled: SOCKET_EMIT_SECRET is not set' });
  } else if (!secretsMatch(req.headers['x-emit-secret'], emitSecret)) {
    return reply(401, { error: 'Unauthorized' });
  }
  let body = '';
  let tooLarge = false;
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > MAX_EMIT_BODY) {
      tooLarge = true;
      req.destroy();
    }
  });
  req.on('end', () => {
    if (tooLarge) return;
    try {
      const { room, event, data } = JSON.parse(body);
      if (typeof room !== 'string' || typeof event !== 'string' || !room || !event) throw new Error('bad shape');
      io.to(room).emit(event, data);
      reply(200, { success: true });
    } catch {
      reply(400, { error: 'Invalid request' });
    }
  });
});

const PORT = process.env.SOCKET_PORT || 3001;
const EMIT_PORT = process.env.SOCKET_EMIT_PORT || 3002;
const EMIT_HOST = process.env.SOCKET_EMIT_HOST || '127.0.0.1';

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  httpServer.listen(PORT, () => console.log(`Socket.io server running on port ${PORT}`));
  emitServer.listen(EMIT_PORT, EMIT_HOST, () => console.log(`Socket emit server on ${EMIT_HOST}:${EMIT_PORT}`));
}

export { io, httpServer, emitServer };
