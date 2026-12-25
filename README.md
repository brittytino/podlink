<div align="center">

<img src="public/icons/icon-192.png" width="88" alt="" />

# PodLink

**Change a habit with a few people beside you.**
Small, anonymous accountability pods with daily check-ins, live chat and help when it gets hard.

[![CI](https://github.com/brittytino/podlink-accountability-pods/actions/workflows/ci.yml/badge.svg)](https://github.com/brittytino/podlink-accountability-pods/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

[Run your own](docs/self-hosting.md) · [Documentation](#documentation) · [Contribute](CONTRIBUTING.md) · [Report a bug](https://github.com/brittytino/podlink-accountability-pods/issues/new/choose)

</div>

![The PodLink home page](docs/images/home.png)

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

## Screenshots

The names and messages are made-up demo data.

| Check in once a day | Talk with your pod |
| --- | --- |
| ![Today page with a check-in form and a ring showing who has checked in](docs/images/today.png) | ![Pod chat beside the list of members](docs/images/pod.png) |
| **See your progress** | **Keep what helps close by** |
| ![Progress page with streaks and a calendar of days](docs/images/progress.png) | ![Toolkit page with a breathing exercise and saved ideas](docs/images/toolkit.png) |
| **Find a crisis line, no account needed** | **Dark theme** |
| ![Crisis lines page](docs/images/crisis.png) | ![Pod chat in the dark theme](docs/images/pod-dark.png) |

<p align="center">
  <img src="docs/images/today-phone.png" width="250" alt="Today page on a phone" />
  <img src="docs/images/pod-phone.png" width="250" alt="Pod chat on a phone" />
  <img src="docs/images/crisis-phone.png" width="250" alt="Crisis lines on a phone" />
</p>

## Run it

With Docker:

```bash
git clone https://github.com/brittytino/podlink-accountability-pods.git
cd podlink-accountability-pods
cp .env.example .env     # then set NEXTAUTH_SECRET: openssl rand -base64 32
docker compose up -d
```

Open http://localhost:3000. No paid services or API keys are needed. Email, Google sign-in, notifications and AI each turn on when you add their settings. See [self-hosting](docs/self-hosting.md) for HTTPS, backups, upgrades and [deploying to Vercel](docs/self-hosting.md#vercel).

From source, with Node.js 22 and PostgreSQL:

```bash
npm install
npm run setup            # writes .env with fresh secrets; check DATABASE_URL in it
npm run db:migrate
npm run db:seed          # optional demo pods
npm run dev
```

With the demo data, sign in as `moth@demo.podlink.invalid`, password `podlink-demo`.

## Documentation

| | |
| --- | --- |
| [Self-hosting](docs/self-hosting.md) | HTTPS, backups, upgrades and every setting |
| [Development](docs/development.md) | Where things are, and how to run the tests |
| [Architecture](docs/ARCHITECTURE.md) | How it fits together, why, and its known limits |
| [Contributing](CONTRIBUTING.md) | How to help, with or without code |
| [Code of conduct](CODE_OF_CONDUCT.md) | How we treat each other |
| [Security policy](SECURITY.md) | How to report a problem privately |
| [Changelog](CHANGELOG.md) | What changed |

## Built with

Next.js, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL and Socket.IO.

## Help out

Translations, accessibility testing and checking crisis numbers for your country matter as much as code. Start with [CONTRIBUTING.md](CONTRIBUTING.md). If PodLink is useful to you, a star helps other people find it.

## Please note

PodLink is peer support. It isn't medical care or an emergency service. Chats are not end-to-end encrypted, so whoever runs a server can read its database. Report security problems [privately](SECURITY.md).

## License

[MIT](LICENSE). Created and maintained by [Tino Britty J](https://github.com/brittytino).
