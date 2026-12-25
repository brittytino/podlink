import { route } from '@/lib/api';
import { notificationsFor } from '@/lib/notifications';
import { requireUser } from '@/lib/session';

export const GET = route(async () => notificationsFor(await requireUser()));
