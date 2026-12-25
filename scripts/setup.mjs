// npm run setup: writes .env with fresh secrets, without touching one that is already there.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import webpush from 'web-push';

if (existsSync('.env')) {
  console.log('.env is already here, so nothing was changed.');
} else {
  const { publicKey, privateKey } = webpush.generateVAPIDKeys();
  const secret = () => randomBytes(32).toString('base64url');
  const values = { NEXTAUTH_SECRET: secret(), CRON_SECRET: secret(), VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey };
  let env = readFileSync('.env.example', 'utf8');
  for (const [name, value] of Object.entries(values)) env = env.replace(new RegExp(`^#? ?${name}=.*$`, 'm'), `${name}=${value}`);
  writeFileSync('.env', env, { mode: 0o600 });
  console.log('Wrote .env with new secrets.');
}
console.log('Next: npm run db:migrate, then npm run db:seed if you want demo data, then npm run dev.');
