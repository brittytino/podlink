# PodLink architecture

How PodLink is put together and why. Each decision points at the code that implements it.

## System map

```mermaid
flowchart LR
    user([Member]) --> web["Next.js app (App Router)<br/>UI + API routes"]
    user <-- "WebSocket" --> sock["Socket.IO server<br/>server.mjs :3001"]
    web --> db[("PostgreSQL via Prisma")]
    web -- "POST /emit :3002" --> sock
    web -.-> ai["OpenRouter / Gemini<br/>names, replies, moderation"]
    web -.-> media[(Cloudinary images)]
    cron["Vercel Cron"] --> web
```

Two processes: the Next.js app (pages, API routes, database access) and a small Socket.IO server for live chat. API routes persist first, then tell the socket server to broadcast.

## Decisions

### ADR-1: Persist first, broadcast second

**Decision.** Sending a message or alert writes to the database in an API route, then calls `emitToPod` / `emitToUser`, which POST to the socket server's internal `/emit` endpoint. If the socket server is unreachable the call is swallowed and clients pick the message up on their next poll.

**Why.** The database is the source of truth, so a socket outage degrades to slower delivery rather than lost messages.

Code: `src/lib/socket-emit.ts`, `server.mjs`.

### ADR-2: Small pods matched by goal and overlapping availability

**Decision.** New members are added to an existing compatible pod until it has 4 members (`pod.members.length < 4` in `pod-assignment.ts`; the README says 4 to 6). Matching compares goal category (with a map of similar categories), and availability windows, handling windows that cross midnight. Demo pods are topped up with bot members.

**Why.** Accountability works best with a few people who are awake at the same time and share a goal.

Code: `src/lib/pod-matching.ts`, `pod-assignment.ts`, `goal-categories.ts`.

### ADR-3: Streaks are strict, with a monthly restore allowance

**Decision.** A streak requires a check-in every consecutive day (`MAX_GAP_DAYS = 0`). A member can restore missed days up to `MAX_RESTORES_PER_MONTH = 3`, and the counter resets at the start of a new month. A cron route breaks expired streaks.

**Why.** Strict streaks create the pressure that makes the habit stick, and the allowance keeps one bad day from erasing months.

Code: `src/lib/streak-manager.ts`, `src/app/api/cron/reset-streaks/route.ts`.

### ADR-4: AI moderation with a deterministic fallback

**Decision.** Messages are checked by a model through OpenRouter through `validateMessage` before being stored. If the key is missing, the call fails, or the reply cannot be parsed, a keyword and pattern filter runs instead. A member can also report a message; the reported text is re-checked and deleted automatically if it is judged offensive, otherwise the report stays pending for review.

**Why.** Moderation must keep working when the AI provider does not, and a mental-health space needs a hard floor.

**Consequences.** The user's text is placed inside the moderation prompt, so a crafted message can try to steer the model; the keyword fallback does not protect against that. Treat model moderation as a layer, not the only control.

Code: `src/lib/content-moderation.ts`, `src/app/api/pods/messages/report/route.ts`.

### ADR-5: Crisis toolkit is a first-class feature

**Decision.** A member can raise a crisis alert to their pod. Alerts have a lifecycle (created, resolved) and are broadcast live, alongside a coping-strategy and hotline directory.

Code: `src/app/api/alerts/*`, `prisma/schema.prisma` (`CrisisAlert`, `CrisisToolkitItem`).

## Known gaps (please read before deploying)

1. ~~The socket server does not authenticate connections.~~ **Fixed.** The browser fetches a 10-minute signed token from `/api/socket/token` (pod id read from the database) and the socket server rejects any connection without a valid one. Rooms are derived from the token, never from client-sent ids, and sender identity comes from the token. See `socket-auth.mjs` and `test/socket-server.test.mjs`.
2. ~~The internal `/emit` endpoint is unauthenticated.~~ **Fixed.** It requires the `SOCKET_EMIT_SECRET` header, listens on `127.0.0.1` by default and caps request size. Residual: a pod member can still emit `message-deleted`, `message-reaction` and `alert-resolved` for their own pod (UI-only events, not data changes); moving these to server-originated emits would close that.
3. **Moderation prompt injection** (see ADR-4).
4. The README previously said streak restores were "1 per 30 days"; the code allows 3 per calendar month. The README now matches the code.
5. Test coverage is limited to scripts under `scripts/`; there is no automated test suite or CI workflow.
