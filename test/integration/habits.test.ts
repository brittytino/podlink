import { describe, expect, it } from 'vitest';
import { addDays, dayToDate, lastDays, localDay } from '@/lib/calendar';
import { Browser, db, newMember, newPod } from '../support/client';

const addCheckIns = (userId: string, days: string[], stayedOnTrack = true) =>
  db.checkIn.createMany({ data: days.map((day) => ({ userId, date: dayToDate(day), stayedOnTrack })) });

describe('check-ins', () => {
  it.each(['America/Los_Angeles', 'UTC', 'Asia/Kolkata', 'Pacific/Auckland'])('keeps a streak going in %s', async (timezone) => {
    const ana = await newMember({ timezone });
    const today = localDay(new Date(), timezone);
    await addCheckIns(ana.id, lastDays(addDays(today, -1), 6));
    const { data } = await ana.post('/api/check-ins', { onTrack: true, mood: 5, note: 'good' });
    expect(data).toMatchObject({ day: today, streak: 7, longest: 7, badges: ['FIRST_CHECK_IN', 'SEVEN_DAY_STREAK'] });
  });

  it('can be corrected the same day, and counts once', async () => {
    const ana = await newMember();
    await ana.post('/api/check-ins', { onTrack: false });
    expect((await ana.post('/api/check-ins', { onTrack: true })).data.streak).toBe(1);
    expect((await ana.get('/api/check-ins')).data).toMatchObject({ totalCheckIns: 1, checkedInToday: true });
    const both = await Promise.all([ana, ana, ana].map((p) => p.post('/api/check-ins', { onTrack: true })));
    expect(both.map((b) => b.data.streak)).toEqual([1, 1, 1]);
  });

  it('restores a missed day and brings the streak back, three times a month', async () => {
    const ana = await newMember();
    const today = localDay(new Date(), 'UTC');
    await addCheckIns(ana.id, lastDays(addDays(today, -6), 10));
    const before = (await ana.get('/api/check-ins')).data;
    expect(before).toMatchObject({ streak: 0, longest: 10, restoresLeft: 3 });
    expect((await ana.post('/api/check-ins/restore', { day: today })).status).toBe(409);
    expect((await ana.post('/api/check-ins/restore', { day: addDays(today, -30) })).status).toBe(409);
    for (const back of [5, 4, 3]) {
      expect((await ana.post('/api/check-ins/restore', { day: addDays(today, -back) })).status).toBe(200);
    }
    expect((await ana.post('/api/check-ins/restore', { day: addDays(today, -2) })).status).toBe(409);
    await addCheckIns(ana.id, [addDays(today, -2), addDays(today, -1)]);
    expect((await ana.get('/api/check-ins')).data.streak).toBe(15);
  });

  it('adds up the pod and celebrates when everyone is on track', async () => {
    const { people: [ana, ben], podId } = await newPod(2);
    expect((await ana.post('/api/check-ins', { onTrack: true })).data.podComplete).toBe(false);
    const { data } = await ben.post('/api/check-ins', { onTrack: true, note: 'nobody should see this' });
    expect(data).toMatchObject({ podComplete: true, badges: ['FIRST_CHECK_IN', 'POD_CHAMPION'] });
    expect((await db.pod.findUniqueOrThrow({ where: { id: podId } })).totalStreak).toBe(2);
    const { data: pod } = await ana.get('/api/pod');
    expect(pod.totalStreak).toBe(2);
    expect(JSON.stringify(pod)).not.toContain('nobody should see this');
  });

  it('tells the pod that someone checked in, not what they answered', async () => {
    const { people: [ana, ben] } = await newPod(2);
    await ben.post('/api/check-ins', { onTrack: false, mood: 1, note: 'hard day' });
    const { data } = await ana.get('/api/pod');
    const seen = data.members.find((m: { id: string }) => m.id === ben.id);
    expect(seen.checkedInToday).toBe(true);
    expect(JSON.stringify(seen)).not.toMatch(/mood|note|hard day|onTrack|slip/i);
  });
});

describe('hourly job', () => {
  it('needs the secret, then ends streaks that ran out', async () => {
    const { people: [ana], podId } = await newPod(1);
    const old = dayToDate(addDays(localDay(new Date(), 'UTC'), -3));
    await db.user.update({ where: { id: ana.id }, data: { currentStreak: 9, lastSuccessfulDay: old } });
    await db.pod.update({ where: { id: podId }, data: { totalStreak: 9 } });
    expect((await ana.get('/api/pod')).data.totalStreak).toBe(0);

    const robot = new Browser();
    expect((await robot.get('/api/cron/hourly')).status).toBe(401);
    const { status, data } = await robot.request('GET', '/api/cron/hourly', undefined, { Authorization: 'Bearer cron-secret-for-tests' });
    expect(status).toBe(200);
    expect(data.streaksEnded).toBeGreaterThanOrEqual(1);
    expect(await db.user.findUniqueOrThrow({ where: { id: ana.id } })).toMatchObject({ currentStreak: 0 });
    expect((await db.pod.findUniqueOrThrow({ where: { id: podId } })).totalStreak).toBe(0);
  });
});

describe('toolkit', () => {
  it('belongs to one person', async () => {
    const [ana, mallory] = [await newMember(), await newMember()];
    const { data: { item } } = await ana.post('/api/toolkit', { title: 'Walk', description: 'Round the block' });
    expect((await mallory.patch(`/api/toolkit/${item.id}`, { title: 'x', description: '' })).status).toBe(404);
    await mallory.delete(`/api/toolkit/${item.id}`);
    expect(await db.crisisToolkitItem.count({ where: { id: item.id } })).toBe(1);
    expect((await ana.patch(`/api/toolkit/${item.id}`, { title: 'Run', description: '' })).status).toBe(200);
    await ana.delete(`/api/toolkit/${item.id}`);
    expect(await db.crisisToolkitItem.count({ where: { id: item.id } })).toBe(0);
  });
});

describe('health', () => {
  it('says very little', async () => {
    expect((await new Browser().get('/api/health')).data).toEqual({ status: 'ok' });
  });
});
