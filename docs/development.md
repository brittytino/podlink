# Development

You need Node.js 22 and PostgreSQL. Set up as in the [README](../README.md#run-it), then `npm run dev`. The app is on port 3000 and live chat on 3001.

## Where things are

| | |
| --- | --- |
| `src/app/(site)` | Public pages |
| `src/app/(auth)`, `onboarding`, `join` | Getting in |
| `src/app/(app)` | Pages for members |
| `src/app/api` | The API. Routes are thin and call `src/lib` |
| `src/lib` | Rules and data access |
| `src/components/ui` | Buttons, fields, dialogs |
| `server.mjs` | Live chat server |
| `scripts` | Setup, hourly jobs, making moderators |
| `android` | Capacitor project |

## Tests

| Command | What it covers |
| --- | --- |
| `npm run check` | Lint, types, unit tests and the live chat server. No database. |
| `npm run build && npm run test:integration` | The API, including tries at reading other people's data |
| `npm run test:e2e` | Whole journeys in a desktop and a phone browser. Uses the build too. |

The last two empty the database in `TEST_DATABASE_URL` (`podlink_test` on localhost unless set). They refuse one without "test" in its name. To run both at once, give one its own `TEST_PORT` and `TEST_DATABASE_URL`. The browser tests need port 3001, so stop `npm run dev` first.

## Changing the database

Edit `prisma/schema.prisma`, run `npm run db:migrate:dev -- --name what_changed`, and commit the migration.

## Android

`npm run mobile:sync`, then `npm run mobile:open`. The app is a window onto a server: set `server.url` in `capacitor.config.ts` to yours.
