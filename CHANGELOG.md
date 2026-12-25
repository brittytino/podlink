# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.0.0] - Unreleased

A rebuild of the app for anyone, anywhere, and for running it yourself. Read [upgrading from 0.x](docs/self-hosting.md#from-version-0x) first.

### Added
- Private pods with invite links, blocking, and a moderation queue
- Time zones, email and browser reminders, an installable app, offline crisis lines
- Data download, account deletion, password reset, dark theme
- Docker setup, `npm run setup`, integration and browser tests

### Changed
- Cloudinary, reCAPTCHA, email, Google and AI are all optional
- Streaks are worked out from check-ins in each member's time zone
- Passwords need at least 10 characters. Gender is no longer asked for.

### Fixed
- Members could read and change other people's pods, messages and profiles through the API
- Live updates sent to the wrong place, chat stuck after 50 messages, support requests that couldn't be closed

### Removed
- Public claims, reviews and numbers that couldn't be backed up
- Real people's details from the demo data

## [0.1.0] - 2025-01-17
- Initial public release of PodLink
