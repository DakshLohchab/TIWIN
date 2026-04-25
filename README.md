# SparkLink

SparkLink is a full-stack dating and social app inspired by Tinder-style swiping and Omegle-style random chat. It includes a Node/Express API, Supabase-backed auth and Postgres storage, Socket.IO real-time chat, a React web app, and an Expo React Native Android app.

## Step 1: Folder Structure

```text
.
├── backend
│   ├── src
│   │   ├── config
│   │   ├── controllers
│   │   ├── middleware
│   │   ├── models
│   │   ├── routes
│   │   ├── scripts
│   │   ├── services
│   │   ├── sockets
│   │   └── utils
│   └── .env.example
├── web
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   ├── context
│   │   └── data
│   └── .env.example
├── mobile
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   └── config
│   └── .env.example
├── docs
└── docker-compose.yml
```

## Step 2: Backend Implementation

The backend lives in `backend/src`.

- Express REST API with controllers, routes, middleware, services, and models.
- Supabase authentication with role-based access for `user` and `admin`.
- Configurable strict age gate through `MINIMUM_AGE`.
- Supabase/Postgres tables for users, matches, messages, random sessions, and reports.
- Socket.IO events for live match chat, random queueing, seen receipts, skip, and reveal consent.
- Moderation hooks for text filtering, image moderation placeholders, selfie verification mock, block, report, suspend, and ban.
- Supabase hooks for email auth, phone OTP, and Google token exchange. Push notifications are still placeholder-backed.
- Chat messages are encrypted at rest with a mock AES-GCM layer. Replace the mock with true client-side E2E encryption before a real launch.

## Step 3: Frontend UI Screens

The React web app lives in `web/src`.

- Auth screen: email signup/login, phone OTP, Google mock.
- Swipe deck: animated Tinder-style cards, like/pass, report modal.
- Matches: real-time Socket.IO chat, media placeholder, delivered/seen status display.
- Random chat: anonymous queue, skip, consent-based reveal, video placeholder.
- Profile: edit profile, photos, interests, age, preferences, privacy, selfie verification.
- Admin: metrics, user moderation, report resolution.
- Tailwind CSS, dark mode, mobile-first responsive layout, and Framer Motion swipe animations.

The React Native Android app lives in `mobile/src`.

- Expo-based Android app with auth, discover, matches, random chat, profile, and admin summary screens.
- Native swipe gestures with `Animated` and `PanResponder`.
- Socket.IO client integration for real-time chat.
- Supabase client placeholder config and Expo notification permission entry.

## Step 4: API Integration

Web API integration is in `web/src/api/client.js` and `web/src/api/socket.js`.

Mobile API integration is in `mobile/src/api/client.js` and `mobile/src/api/socket.js`.

Both clients:

- Store Supabase access tokens locally.
- Attach `Authorization: Bearer <token>` to protected requests.
- Connect to Socket.IO with the token in the handshake.
- Fall back to demo data when the API is not running, so the UI remains inspectable.

## Step 5: Basic Styling and Animations

- Web styling uses Tailwind CSS plus small component classes in `web/src/styles.css`.
- Web swipe animations use Framer Motion drag gestures.
- Android swipe gestures use React Native `Animated` and `PanResponder`.
- Color palette uses ember, lagoon, slate, and white/ink neutrals with dark mode support.
- Interfaces are card-based, mobile-first, and designed around repeatable app workflows rather than a marketing page.

## Step 6: Run the Project

Install dependencies:

```bash
npm install
```

Configure the backend:

```bash
copy backend\.env.example backend\.env
```

Fill the Supabase values in `backend/.env` and apply the SQL migration in [docs/supabase-setup.md](/c:/Data/projects/dating_app/docs/supabase-setup.md:1).

Start the API:

```bash
npm run dev:backend
```

Create an admin account:

```bash
npm run seed:admin -w backend
```

Start the web app:

```bash
copy web\.env.example web\.env
npm run dev:web
```

Open `http://localhost:5173`.

If the API is offline, use the `Preview app locally` button on the auth screen to inspect the full web UI with demo data.

Start the Android app:

```bash
copy mobile\.env.example mobile\.env
npm run dev:mobile
```

For Android emulator, `EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api` and `EXPO_PUBLIC_SOCKET_URL=http://10.0.2.2:4000` are already set in the example. For a physical device, replace `10.0.2.2` with your machine's LAN IP address.

## Production Notes

- Replace mock selfie/image moderation with real identity and trust-safety providers.
- Replace server-side AES-GCM mock encryption with true client-side E2E encryption and managed key rotation.
- Move the random-chat waiting queue from memory to Redis before horizontal scaling.
- Finish direct Supabase Storage uploads, virus scanning, signed URLs, and lifecycle policies.
- Add automated tests, audit logging, and observability before public release.
