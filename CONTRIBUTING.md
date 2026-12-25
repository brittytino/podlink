# Contributing

Thank you for helping. You don't need to write code: checking crisis numbers for your country, testing with a screen reader, and clear bug reports are all valuable.

## Code

1. For anything large, open an issue first so we can agree on the approach.
2. Fork, then set up as in the [README](README.md#run-it). [docs/development.md](docs/development.md) shows where things are.
3. Make the change on a branch, with a test if it changes behaviour.
4. Run `npm run check`. For server or interface changes, also run the [integration and browser tests](docs/development.md#tests).
5. Open a pull request and fill in the template. Screenshots help for visual changes.

## What to keep in mind

- **Someone may be having the worst night of their year.** Use plain, kind words. Never shame a slip.
- **Collect less.** A new field about a person needs a reason. The pod should never see moods, notes, emails or time zones.
- **Never trust an id from the browser.** Use the helpers in `src/lib/session.ts`.
- **Everyone can use it.** Keyboard, screen reader, small phone, dark theme.
- **Extras stay optional.** PodLink must work with only a database.
- **Only true claims.** No made-up numbers, reviews or certifications.

## Crisis lines

They live in `src/lib/helplines.ts`. Include a link to the service's own website in your pull request so that someone else can check the number.

By taking part you agree to the [code of conduct](CODE_OF_CONDUCT.md). Contributions are under the [MIT license](LICENSE).
