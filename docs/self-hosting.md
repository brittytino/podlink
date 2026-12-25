# Self-hosting

## Docker on one server

```bash
cp .env.example .env
```

Set these in `.env`:

| Setting | What |
| --- | --- |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32`. Changing it later signs everyone out. |
| `NEXTAUTH_URL` | The address people open, such as `https://pods.example.com` |
| `CRON_SECRET` | Another random value. Turns on reminders and ending old streaks. |
| `POSTGRES_PASSWORD` | Set it before the first start. Letters and digits only. |

Then `docker compose up -d --build`. Use `--build` again whenever you change `NEXTAUTH_URL`. Compose sets `DATABASE_URL` itself. The database is updated on every start.

Make yourself a moderator after signing up:

```bash
docker compose exec db psql -U podlink -c "UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com'"
```

(From source: `npm run admin -- you@example.com`.) Reports then appear under Moderation. Please check them often if you let strangers match with each other.

## HTTPS

Put a proxy in front. Notifications and installing to a home screen only work over HTTPS. With [Caddy](https://caddyserver.com):

```
pods.example.com {
  reverse_proxy localhost:3000
}
```

Live chat uses the same address, so nothing else is needed. Behind two proxies, such as a CDN and then Caddy, set `TRUSTED_PROXIES=2` so that rate limits see the right address. Don't leave port 3000 open to the internet: a visitor who goes around the proxy can make up their address.

## Backups

```bash
docker compose exec -T db pg_dump -U podlink podlink | gzip > podlink-$(date +%F).sql.gz
docker compose cp app:/data/uploads ./uploads-backup
```

## Upgrades

Back up first, then `git pull && docker compose up -d --build`.

### From version 0.x

- Databases made with `prisma db push` have no migration history. Back up, compare `prisma/migrations` with your database, mark the migrations it already contains with `npx prisma migrate resolve --applied <name>`, then run `npm run db:migrate`.
- The scheduled job moved to `/api/cron/hourly` and needs `CRON_SECRET`.
- People may have to sign in again. Streaks are worked out again from check-ins.
- Try it on a copy of your database first.

## Settings

Everything is in [`.env.example`](../.env.example). Without its settings a feature is hidden, and the rest works.

- **Email.** With `SMTP_*` set, new members must confirm their address. Without it, they can't reset a forgotten password.
- **Google.** Allow the redirect address `https://your-address/api/auth/callback/google`.
- **AI companion.** `AI_BASE_URL`, `AI_MODEL` and, if needed, `AI_API_KEY` for any OpenAI-compatible service. Members' messages to the companion and reported messages are sent there, so choose one you trust.
- **Closed servers.** `DISABLE_SIGNUPS=true` stops new accounts.
- **reCAPTCHA.** Set `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` before building, because it becomes part of the build.

## Vercel

`vercel.json` is ready to use.

1. Create an empty PostgreSQL database. Use its direct address, not a pooled one, because the build also updates the database.
2. Import the repository as a new Vercel project.
3. Add these for **Production**, then deploy: `DATABASE_URL`, `NEXTAUTH_SECRET`, `CRON_SECRET`, `NEXTAUTH_URL` (the final address) and the three `CLOUDINARY_` settings, because Vercel keeps no files.

Each production build runs the migrations. Preview builds don't, so give them their own database or turn them off. For a database from version 0.x, follow [the upgrade steps](#from-version-0x) first; until then the build stops without changing it.

Vercel can't host the live chat server. Without one, chat still works and checks for new messages every few seconds.

## Live chat on a different host

Run `node server.mjs` on a host that stays on, with:

| On both | |
| --- | --- |
| `NEXTAUTH_SECRET` | The same value |

| On the chat host | |
| --- | --- |
| `SOCKET_PORT` | Public port, 3001 unless set |
| `SOCKET_EMIT_PORT`, `SOCKET_EMIT_HOST` | Where it listens for the app, `127.0.0.1:3002` unless set |
| `SOCKET_ALLOWED_ORIGINS` | The app's address |

| On the app | |
| --- | --- |
| `SOCKET_PUBLIC_URL` | The chat server's public address |
| `SOCKET_EMIT_URL` | Where the app reaches `/emit` on it, over HTTPS |

## Hourly jobs

`npm start` and Docker run these for you. On Vercel, `vercel.json` runs them once a day, which is all the free plan allows. For reminders at the right hour, call it hourly from any scheduler:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-address/api/cron/hourly
```

## Health

`/api/health` answers 200 when the app and database are up. Run one copy of the live chat server; several copies don't share who is connected.
