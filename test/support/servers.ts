import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

/**
 * Settings for the app under test. The database is emptied before every run, so it has to be one that
 * says it is for tests.
 */
export const PORT = Number(process.env.TEST_PORT) || 3100;
export const BASE_URL = `http://localhost:${PORT}`;
export const DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/podlink_test';

export const testEnv: NodeJS.ProcessEnv = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  NODE_ENV: 'production',
  DATABASE_URL,
  NEXTAUTH_URL: BASE_URL,
  NEXTAUTH_SECRET: 'only-for-tests-only-for-tests-only-for-tests',
  BCRYPT_COST: '4',
  CRON_SECRET: 'cron-secret-for-tests',
  SOCKET_PORT: String(PORT + 1),
  SOCKET_EMIT_PORT: String(PORT + 2),
  SOCKET_PUBLIC_URL: `http://localhost:${PORT + 1}`,
  UPLOADS_DIR: `./data/test-uploads-${PORT}`,
  NEXT_TELEMETRY_DISABLED: '1',
};

export function prepareDatabase() {
  const name = new URL(DATABASE_URL).pathname.slice(1);
  if (!name.includes('test')) {
    throw new Error(`Refusing to empty the database "${name}". Point TEST_DATABASE_URL at one with "test" in its name.`);
  }
  const env = { ...process.env, DATABASE_URL };
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], { env, stdio: 'pipe' });
  execFileSync('npx', ['prisma', 'db', 'execute', '--stdin', '--url', DATABASE_URL], {
    env,
    input: 'TRUNCATE users, pods, rate_limits CASCADE;',
    stdio: 'pipe',
  });
}

export async function startServers(): Promise<() => void> {
  if (!existsSync('.next/BUILD_ID')) throw new Error('Run `npm run build` first. These tests use the built app.');
  rmSync(testEnv.UPLOADS_DIR!, { recursive: true, force: true });
  const run = (args: string[]): ChildProcess =>
    spawn(process.execPath, args, { env: testEnv, stdio: ['ignore', process.env.DEBUG ? 'inherit' : 'ignore', 'inherit'] });
  const servers = [run(['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)]), run(['server.mjs'])];
  const stop = () => servers.forEach((s) => s.kill('SIGTERM'));

  const waitFor = async (url: string) => {
    for (let i = 0; i < 100; i += 1) {
      if (await fetch(url).then((r) => r.ok, () => false)) return;
      await new Promise((r) => setTimeout(r, 200));
    }
    stop();
    throw new Error(`${url} did not come up`);
  };
  await Promise.all([waitFor(`${BASE_URL}/api/health`), waitFor(`http://localhost:${testEnv.SOCKET_PORT}/healthz`)]);
  return stop;
}
