// Socket authentication helpers (shared by server.mjs and the tests).
// Tokens are short-lived HS256 JWTs minted by the Next.js app at /api/socket/token and checked here,
// so the socket server never trusts a userId or podId sent by the client.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const TOKEN_AUDIENCE = 'podlink-socket';

const b64url = (input) => Buffer.from(input).toString('base64url');

export function signSocketToken(claims, secret, { ttlSeconds = 600, now = Date.now() } = {}) {
  const iat = Math.floor(now / 1000);
  const payload = { ...claims, aud: TOKEN_AUDIENCE, iat, exp: iat + ttlSeconds };
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

/** Returns the claims, or null for anything that is not a valid, unexpired token for this server. */
export function verifySocketToken(token, secret, now = Date.now()) {
  if (!secret || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [head, body, sig] = parts;
  try {
    if (JSON.parse(Buffer.from(head, 'base64url').toString()).alg !== 'HS256') return null;
    const expected = createHmac('sha256', secret).update(`${head}.${body}`).digest();
    const given = Buffer.from(sig, 'base64url');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (claims.aud !== TOKEN_AUDIENCE) return null;
    if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now) return null;
    if (typeof claims.sub !== 'string' || !claims.sub) return null;
    return claims;
  } catch {
    return null;
  }
}

/** Constant-time string comparison for shared secrets. */
export function secretsMatch(given, expected) {
  if (typeof given !== 'string' || typeof expected !== 'string' || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Both processes work these out from the same setting, so one NEXTAUTH_SECRET is enough. Set the
 * SOCKET_ ones only if the socket server is run by someone who should not hold the app's secret.
 */
export function resolveSecrets(env = process.env) {
  const tokenSecret = env.SOCKET_AUTH_SECRET || env.AUTH_SECRET || env.NEXTAUTH_SECRET || '';
  const emitSecret =
    env.SOCKET_EMIT_SECRET ||
    (tokenSecret && createHmac('sha256', tokenSecret).update('podlink-socket-emit').digest('base64url'));
  return { tokenSecret, emitSecret };
}
