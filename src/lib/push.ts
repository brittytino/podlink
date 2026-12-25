import webpush from 'web-push';
import { appUrl, pushEnabled } from './env';
import { prisma } from './prisma';

/** The browser makers' push services. Anything else a client sends would be us calling a stranger's URL. */
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
];

export function isPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.some((host) => host.test(url.hostname));
  } catch {
    return false;
  }
}

export interface Notification {
  title: string;
  body: string;
  path: string;
  tag: string;
}

/** Keep titles and bodies vague: they show up on lock screens. */
export async function sendPush(userIds: string[], notification: Notification): Promise<Set<string>> {
  const reached = new Set<string>();
  if (!pushEnabled() || userIds.length === 0) return reached;
  const subscriptions = await prisma.pushSubscription.findMany({ where: { userId: { in: userIds } } });
  const vapidDetails = {
    subject: process.env.VAPID_SUBJECT || appUrl(),
    publicKey: process.env.VAPID_PUBLIC_KEY!,
    privateKey: process.env.VAPID_PRIVATE_KEY!,
  };
  await Promise.all(
    subscriptions.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(notification),
          { vapidDetails, TTL: 3600, timeout: 10_000, urgency: 'high' },
        );
        reached.add(s.userId);
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await prisma.pushSubscription.deleteMany({ where: { id: s.id } });
        } else {
          console.error(`[push] could not send: ${status ?? (error as Error).message}`);
        }
      }
    }),
  );
  return reached;
}
