import { randomInt, randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { BASE_URL, DATABASE_URL } from './servers';

export const db = new PrismaClient({ datasourceUrl: DATABASE_URL });

/** A browser, more or less: keeps cookies, sends JSON, and has an address of its own. */
export class Browser {
  private cookies = new Map<string, string>();
  readonly ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

  async request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const form = body instanceof FormData || body instanceof URLSearchParams;
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      redirect: 'manual',
      headers: {
        ...(!form && body !== undefined && { 'Content-Type': 'application/json' }),
        'X-Forwarded-For': this.ip,
        Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        ...headers,
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const at = pair.indexOf('=');
      const [name, value] = [pair.slice(0, at), pair.slice(at + 1)];
      if (value && !/max-age=0|expires=thu, 01 jan 1970/i.test(line)) this.cookies.set(name, value);
      else this.cookies.delete(name);
    }
    const text = await response.text();
    let data: any = text;
    try {
      data = JSON.parse(text);
    } catch {}
    return { status: response.status, data, headers: response.headers };
  }

  get = (path: string) => this.request('GET', path);
  post = (path: string, body: unknown = {}) => this.request('POST', path, body);
  patch = (path: string, body: unknown) => this.request('PATCH', path, body);
  put = (path: string, body: unknown = {}) => this.request('PUT', path, body);
  delete = (path: string, body?: unknown) => this.request('DELETE', path, body);

  hasSession = () => [...this.cookies.keys()].some((name) => name.includes('session-token'));

  /** Signs in the way the form does. Returns the error code, or null when it worked. */
  async signIn(email: string, password: string): Promise<string | null> {
    const { data } = await this.get('/api/auth/csrf');
    const { data: result } = await this.request(
      'POST',
      '/api/auth/callback/credentials',
      new URLSearchParams({ email, password, csrfToken: data.csrfToken, callbackUrl: BASE_URL }),
      { 'X-Auth-Return-Redirect': '1' },
    );
    const url = new URL(result.url);
    return url.searchParams.get('code') ?? url.searchParams.get('error');
  }
}

export const PASSWORD = 'correct horse battery';
export const newEmail = () => `${randomUUID()}@example.com`;

export interface Person extends Browser {
  id: string;
  email: string;
}

/** Someone who has signed up and signed in. */
export async function newMember(options: Partial<{ timezone: string; goalCategory: string; onboarded: boolean }> = {}) {
  const browser = new Browser() as Person;
  browser.email = newEmail();
  const { status, data } = await browser.post('/api/auth/register', {
    email: browser.email,
    password: PASSWORD,
    ofAge: true,
    timezone: options.timezone ?? 'UTC',
  });
  if (status !== 200) throw new Error(`register: ${status} ${JSON.stringify(data)}`);
  const error = await browser.signIn(browser.email, PASSWORD);
  if (error) throw new Error(`sign in: ${error}`);
  browser.id = (await db.user.findUniqueOrThrow({ where: { email: browser.email } })).id;
  if (options.onboarded !== false) {
    const goalCategory = options.goalCategory ?? 'quit_smoking';
    const answer = await browser.post('/api/onboarding', {
      displayName: 'Quiet Otter',
      timezone: options.timezone ?? 'UTC',
      availability: { start: '08:00', end: '22:00' },
      goal: { goalType: goalCategory.startsWith('quit') ? 'QUIT_HABIT' : 'BUILD_HABIT', goalCategory },
    });
    if (answer.status !== 200) throw new Error(`onboarding: ${JSON.stringify(answer.data)}`);
  }
  return browser;
}

/** A private pod with `size` members. The first one runs it. */
export async function newPod(size: number, options: Parameters<typeof newMember>[0] = {}) {
  const people = await Promise.all(Array.from({ length: size }, () => newMember(options)));
  const [owner, ...others] = people;
  const made = await owner.post('/api/pod/join', { how: 'create', name: 'Test Pod' });
  if (made.status !== 200) throw new Error(`create pod: ${JSON.stringify(made.data)}`);
  const { data: pod } = await owner.get('/api/pod');
  for (const person of others) {
    const joined = await person.post('/api/pod/join', { how: 'code', code: pod.inviteCode });
    if (joined.status !== 200) throw new Error(`join pod: ${JSON.stringify(joined.data)}`);
  }
  return { people, podId: pod.id as string, inviteCode: pod.inviteCode as string };
}
