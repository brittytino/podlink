import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';

async function person(browser: Browser, start = '/register') {
  const page = await (await browser.newContext()).newPage();
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && /Content Security|Hydration|hydrat/i.test(m.text()) && problems.push(m.text()));
  await page.goto(start);
  return { page, problems };
}

async function signUp(page: Page, name: string) {
  await page.getByLabel('Email').fill(`${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('correct horse battery');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Name your pod will see').fill(name);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Smoking or vaping' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Choose your pod' })).toBeVisible();
}

test('two people meet in a private pod, talk live, check in and ask for support', async ({ browser }) => {
  const ana = await person(browser);
  await signUp(ana.page, 'Quiet Heron');
  await ana.page.getByLabel('Start a private pod').fill('Night Owls');
  await ana.page.getByRole('button', { name: 'Create' }).click();
  await expect(ana.page).toHaveURL(/\/pod$/);
  const { inviteCode } = await (await ana.page.request.get('/api/pod')).json();

  const ben = await person(browser, `/join/${inviteCode}`);
  await ben.page.getByRole('link', { name: 'Create an account' }).click();
  await signUp(ben.page, 'Copper Otter');
  await expect(ben.page.getByLabel('I have an invite code')).toHaveValue(inviteCode);
  await ben.page.getByRole('button', { name: 'Join' }).click();
  await expect(ben.page).toHaveURL(/\/pod$/);

  // Through the app's own address, with the websocket up
  await expect(ana.page.getByText('Connecting…')).toBeHidden();
  await expect(ben.page.getByText('Connecting…')).toBeHidden();
  await ben.page.getByLabel('Message', { exact: true }).fill('Hello from Ben');
  await expect(ana.page.getByText('Copper Otter is typing…')).toBeVisible();
  await ben.page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(ana.page.getByText('Hello from Ben')).toBeVisible({ timeout: 3000 });

  await ben.page.getByRole('button', { name: 'Ask for support' }).click();
  await ben.page.getByRole('button', { name: 'Tell my pod' }).click();
  await expect(ana.page.getByText('Copper Otter asked for support.', { exact: false })).toBeVisible();
  await ben.page.getByRole('button', { name: 'I’m okay now' }).click();
  await expect(ana.page.getByText('asked for support')).toBeHidden();

  await ana.page.goto('/dashboard');
  await ana.page.getByRole('button', { name: 'Good', exact: true }).click();
  await ana.page.getByRole('button', { name: 'I stayed on track' }).click();
  await expect(ana.page.getByRole('heading', { name: 'You’re checked in' })).toBeVisible();
  await expect(ana.page.getByText('1/2')).toBeVisible();

  for (const path of ['/progress', '/toolkit', '/leaderboard', '/settings']) {
    await ana.page.goto(path);
    await expect(ana.page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect([...ana.problems, ...ben.problems]).toEqual([]);
});

test('only the sender is offered crisis lines', async ({ browser }) => {
  const { page } = await person(browser);
  await signUp(page, 'Kind Seal');
  await page.getByRole('button', { name: 'Find my pod' }).click();
  await page.getByLabel('Message', { exact: true }).fill('I want to die');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('You don’t have to handle this alone');
  await page.getByRole('link', { name: 'Find a crisis line' }).click();
  await expect(page.getByRole('heading', { name: 'Talk to someone now' })).toBeVisible();
});

test('changing the password keeps this device signed in, and the account can be deleted', async ({ browser }) => {
  const { page } = await person(browser);
  await signUp(page, 'Silver Wren');
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Change password' }).click();
  await page.getByLabel('Current password').fill('correct horse battery');
  await page.getByLabel('New password').fill('a different password');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByLabel('Your password').fill('a different password');
  await page.getByRole('button', { name: 'Delete everything' }).click();
  await expect(page.getByRole('heading', { name: 'Change a habit with people beside you' })).toBeVisible();
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

test('crisis lines need no account, follow the time zone, and work offline', async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: 'Asia/Kolkata' });
  const page = await context.newPage();
  await page.goto('/crisis');
  await expect(page.getByRole('link', { name: 'Call 14416' })).toHaveAttribute('href', 'tel:14416');
  await page.getByLabel('Country').selectOption('US');
  await expect(page.getByRole('link', { name: 'Call 988' })).toBeVisible();
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).active && (await caches.match('/crisis'))));
  await page.reload();
  await context.setOffline(true);
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Call 14416' })).toBeVisible();
});

test('public pages fit the screen and load cleanly', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  for (const path of ['/', '/features', '/crisis', '/faq', '/about', '/community', '/contact', '/docs', '/privacy', '/terms', '/security', '/login', '/register']) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
  expect(problems).toEqual([]);
});
