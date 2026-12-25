<div align="center">

<img src="public/icons/icon-192.png" width="88" alt="" />

# PodLink

**Change a habit with a few people beside you.**
Small, anonymous accountability pods with daily check-ins, live chat and help when it gets hard.

[![CI](https://github.com/brittytino/podlink-accountability-pods/actions/workflows/ci.yml/badge.svg)](https://github.com/brittytino/podlink-accountability-pods/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

[Live site](https://podlink-chi.vercel.app) · [Run your own](docs/self-hosting.md) · [Contribute](CONTRIBUTING.md)

</div>

![The Today page: a daily check-in next to a ring showing who in the pod has checked in](docs/images/today.png)

Habit apps are good at counting days. They're less good at the evening when counting isn't enough. PodLink puts up to five people with a similar goal in that evening with you.

## What you get

- **Pods.** Get matched by goal and waking hours, or start a private pod for friends, family or a class with an invite link.
- **One honest check-in a day.** On track or slipped, with a private mood and note. Days follow your own time zone, and you can restore three missed days a month.
- **Live chat.** Pictures, reactions and typing, with reporting, blocking and a moderation queue.
- **Ask for support.** One button tells your whole pod. Your own toolkit and a breathing exercise are there too.
- **Crisis lines for many countries.** No account needed, and they still open without a connection.
- **Real privacy.** Made-up names, no ads, no trackers. Download or delete everything yourself.
- **For everyone.** Keyboard and screen reader friendly, light and dark, installable on a phone.
- **Optional AI companion.** Always labelled as AI. Works with any OpenAI-compatible service, including a local one. Off unless you set it up.

| Chat with your pod | On a phone |
| --- | --- |
| ![Pod chat in the dark theme](docs/images/pod-dark.png) | <img src="docs/images/today-phone.png" width="260" alt="The Today page on a phone" /> |

## Run it

With Docker:

```bash
git clone https://github.com/brittytino/podlink-accountability-pods.git
cd podlink-accountability-pods
cp .env.example .env     # then set NEXTAUTH_SECRET: openssl rand -base64 32
docker compose up -d
```

Open http://localhost:3000. No paid services or API keys are needed. Email, Google sign-in, notifications and AI each turn on when you add their settings. See [self-hosting](docs/self-hosting.md) for HTTPS, backups and upgrades.

From source, with Node.js 22 and PostgreSQL:

```bash
npm install
npm run setup            # writes .env with fresh secrets; check DATABASE_URL in it
npm run db:migrate
npm run db:seed          # optional demo pods
npm run dev
```

With the demo data, sign in as `moth@demo.podlink.invalid`, password `podlink-demo`.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL and Socket.IO. [How it fits together](docs/ARCHITECTURE.md).

## Help out

Translations, accessibility testing and checking crisis numbers for your country matter as much as code. Start with [CONTRIBUTING.md](CONTRIBUTING.md). If PodLink is useful to you, a star helps other people find it.

## Please note

PodLink is peer support. It isn't medical care or an emergency service. Chats are not end-to-end encrypted, so whoever runs a server can read its database. Report security problems [privately](SECURITY.md).

## License

[MIT](LICENSE). Created and maintained by [Tino Britty J](https://github.com/brittytino).
