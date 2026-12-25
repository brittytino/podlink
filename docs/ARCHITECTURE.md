# Architecture

```mermaid
flowchart LR
    member([Member]) --> app["Next.js app :3000<br/>pages and API"]
    app -- "/socket.io" --> live["Live chat server<br/>server.mjs :3001"]
    app --> db[(PostgreSQL)]
    app -- "/emit, private :3002" --> live
    jobs["Hourly jobs"] --> app
    app -.-> extras["Optional: email, push,<br/>Google, Cloudinary, AI"]
```

`npm start` runs the app, the live chat server and the hourly jobs.

## Decisions

**Save first, then tell people.** Every change is saved by the API, which then asks the chat server to announce it. If the chat server is down nothing is lost, and browsers ask for new messages every few seconds instead. `src/lib/realtime.ts`

**The server decides who you are.** Routes use `requireUser` or `requirePodMember`, which read the account from the database each time. No route takes a user or pod id on trust. Chat connections use a ten-minute signed token that names the pod. `src/lib/session.ts`, `socket-auth.mjs`

**A day is a date in your time zone.** Check-ins are stored as calendar dates. Streaks are always worked out from them, so they can't drift. `src/lib/calendar.ts`, `src/lib/streaks.ts`

**A slip stays private.** The pod sees who has checked in and their streak, not the answer, mood or note. (A streak that goes back to zero can still be guessed at.) `src/lib/pod-view.ts`

**Matching is plain rules.** Same goal first, then related goals, then the most shared waking hours. No AI. `src/lib/matching.ts`

**Safety without AI.** Slurs are blocked, and messages that suggest danger show crisis lines to the sender only. Both use word patterns that run on the server, and both will miss things. People can report and block. If AI is set up it can also check reported messages. `src/lib/safety.ts`, `src/lib/moderation.ts`

**Extras are optional.** Each outside service is off until its settings are there. `src/lib/env.ts`

## Known limits

- Chats are not end-to-end encrypted.
- One live chat server at a time. Running several would need a shared Socket.IO adapter.
- English only for now. Danger patterns only recognise English.
- Members can be in one pod at a time.
