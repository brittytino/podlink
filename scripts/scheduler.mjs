// Runs the hourly jobs (reminders, ended streaks) for people hosting PodLink themselves.
const base = process.env.INTERNAL_APP_URL || `http://127.0.0.1:${process.env.PORT || 3000}`;
const secret = process.env.CRON_SECRET;

async function run() {
  try {
    const response = await fetch(`${base}/api/cron/hourly`, { headers: { Authorization: `Bearer ${secret}` } });
    console.log(`[jobs] ${response.status} ${await response.text()}`);
  } catch (error) {
    console.error('[jobs] could not reach the app:', error.message);
  }
}

if (!secret) {
  console.log('[jobs] CRON_SECRET is not set, so reminders and streak clean-up are off.');
  setInterval(() => {}, 2 ** 30); // Stay up: ending would stop the app and live chat with it
} else {
  setTimeout(run, 20_000);
  // Every quarter of an hour, because some time zones are not a whole number of hours apart
  setInterval(run, 15 * 60_000);
}
