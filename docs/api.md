# SparkLink API

Base URL: `http://localhost:4000/api`

## Auth

- `POST /auth/signup` creates an email user and enforces `MINIMUM_AGE`.
- `POST /auth/login` returns `{ token, user }`.
- `POST /auth/google` accepts a Firebase Google ID token. In local mode it uses a mock token verifier.
- `POST /auth/phone/start` starts a mock OTP flow. Local OTP is `123456`.
- `POST /auth/phone/verify` verifies phone OTP and returns `{ token, user }`.
- `GET /auth/me` returns the active user.

## Profile

- `GET /profile/me` gets the profile.
- `PUT /profile/me` edits profile, photos, birth date, interests, location, and match preferences.
- `PATCH /profile/privacy` updates visibility and privacy flags.
- `POST /profile/verify/selfie` runs mock selfie verification.
- `POST /profile/block/:userId` blocks a user.
- `GET /profile/discover` returns recommended profiles and requires age verification.

## Matching

- `POST /matches/swipe` with `{ targetUserId, direction }`.
- `GET /matches` lists mutual matches.

## Messaging

- `GET /messages/matches/:matchId` lists decrypted message previews for the signed-in user.
- `POST /messages/matches/:matchId` sends a REST fallback message.
- Socket event `message:send` sends live match or random-chat messages.
- Socket event `message:seen` updates seen status.

## Random Chat

- Socket event `random:join` joins the random queue.
- Socket event `random:reveal` records reveal consent.
- Socket event `random:skip` ends the current random session.
- `GET /random/active` gets the active random session.
- `POST /random/:sessionId/reveal` REST reveal fallback.
- `POST /random/:sessionId/skip` REST skip fallback.

## Reports and Admin

- `POST /reports` creates a moderation report.
- `GET /admin/dashboard` returns operational metrics.
- `GET /admin/users` lists users.
- `PATCH /admin/users/:userId/status` bans, suspends, or restores a user.
- `GET /admin/reports` lists reports.
- `PATCH /admin/reports/:reportId` resolves a report and can apply a warning, suspension, or ban.
