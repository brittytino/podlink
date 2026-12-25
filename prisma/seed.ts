import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { addDays, dayToDate, lastDays, localDay } from '../src/lib/calendar';

/**
 * Made-up people to try PodLink with. Everyone's password is "podlink-demo".
 * It only ever touches accounts ending in @demo.podlink.invalid, and refuses to run in production.
 */
const prisma = new PrismaClient();
const DOMAIN = '@demo.podlink.invalid';

const PODS = [
  {
    name: 'Copper Lighthouse',
    goalType: 'QUIT_HABIT' as const,
    goalCategory: 'quit_social_media',
    people: [
      ['heron', 'Quiet Heron', 23],
      ['otter', 'Copper Otter', 12],
      ['finch', 'Early Finch', 41],
      ['moth', 'Velvet Moth', 5],
    ] as [string, string, number][],
  },
  {
    name: 'Mossy Trail',
    goalType: 'BUILD_HABIT' as const,
    goalCategory: 'build_exercise',
    people: [
      ['seal', 'Kind Seal', 9],
      ['wren', 'Silver Wren', 17],
      ['kite', 'Golden Kite', 3],
    ] as [string, string, number][],
  },
];

const CHAT: [string, string][] = [
  ['finch', 'Morning all. Phone stayed in the kitchen last night.'],
  ['otter', 'That’s the one that finally worked for me too'],
  ['moth', 'I scrolled for two hours yesterday. Feeling a bit silly about it.'],
  ['heron', 'Not silly. You noticed and you came back. What was going on before you picked it up?'],
  ['moth', 'Just couldn’t sleep, honestly'],
  ['finch', 'I keep a paperback by the bed for exactly that. Want a recommendation?'],
];

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('The demo data is not for production.');
  await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
  await prisma.pod.deleteMany({ where: { name: { in: PODS.map((p) => p.name) }, members: { none: {} } } });

  const password = await bcrypt.hash('podlink-demo', 10);
  const now = new Date();
  const today = localDay(now, 'UTC');
  const ids = new Map<string, string>();

  for (const { people, ...pod } of PODS) {
    const saved = await prisma.pod.create({
      data: { ...pod, maxMembers: 5, totalStreak: people.reduce((sum, p) => sum + p[2], 0) },
    });
    for (const [key, displayName, streak] of people) {
      // Velvet Moth hasn't checked in yet, so there is something to try
      const last = key === 'moth' ? addDays(today, -1) : today;
      const slip = addDays(last, -streak);
      const earlier = lastDays(addDays(slip, -1), 30).filter((_, i) => (i * 7 + streak) % 11 !== 0);
      const user = await prisma.user.create({
        data: {
          email: key + DOMAIN,
          username: `demo_${key}`,
          password,
          fullName: displayName,
          displayName,
          emailVerified: true,
          onboardingComplete: true,
          timezone: 'UTC',
          availabilityHours: { start: '08:00', end: '22:00' },
          goalType: pod.goalType,
          goalCategory: pod.goalCategory,
          podId: saved.id,
          podLastReadAt: now,
          currentStreak: streak,
          longestStreak: Math.max(streak, 21),
          lastSuccessfulDay: dayToDate(last),
          lastCheckIn: now,
          role: key === 'finch' ? 'ADMIN' : 'MEMBER',
          checkIns: {
            create: [
              ...earlier.map((day) => ({ date: dayToDate(day), stayedOnTrack: true })),
              { date: dayToDate(slip), stayedOnTrack: false, mood: 2, note: 'Long day. Trying again tomorrow.' },
              ...lastDays(last, streak).map((day, i) => ({ date: dayToDate(day), stayedOnTrack: true, mood: 3 + (i % 3) })),
            ],
          },
          toolkitItems: {
            create: [
              { title: 'Wait ten minutes', description: 'Set a timer. Decide after it.', orderPosition: 0 },
              { title: 'Phone in the kitchen', description: 'Charger lives there now.', orderPosition: 1 },
              { title: 'Walk round the block', description: 'Even in the rain.', orderPosition: 2 },
            ],
          },
          achievements: { create: [{ badgeType: 'FIRST_CHECK_IN' }, ...(streak >= 7 ? [{ badgeType: 'SEVEN_DAY_STREAK' as const }] : [])] },
        },
      });
      ids.set(key, user.id);
    }
    if (pod.name === PODS[0].name) {
      for (const [i, [key, messageText]] of CHAT.entries()) {
        await prisma.podMessage.create({
          data: {
            podId: saved.id,
            userId: ids.get(key)!,
            messageText,
            createdAt: new Date(now.getTime() - (CHAT.length - i) * 7 * 60_000),
            ...(i === 3 && { reactions: { create: [{ userId: ids.get('moth')!, emoji: '❤️' }, { userId: ids.get('finch')!, emoji: '❤️' }] } }),
          },
        });
      }
    }
  }
  console.log(`Demo data is ready. Sign in as moth${DOMAIN} with the password "podlink-demo".`);
  console.log(`finch${DOMAIN} is a moderator.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
