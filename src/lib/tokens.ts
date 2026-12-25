import { createHash, randomBytes } from 'node:crypto';

/** One-time link tokens. Only the hash is stored, so a leaked database can't be used to sign in. */
export const newToken = () => {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token) };
};

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
