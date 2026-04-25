# Supabase Setup

This project now uses Supabase for:

- Auth
- Postgres data storage
- Storage buckets for profile photos and media
- Admin seeding through the service-role key

## 1. Create a Supabase project

1. Go to the Supabase dashboard and create a new project.
2. Wait for the database to finish provisioning.
3. Open `Project Settings -> API` and copy:
   - `Project URL`
   - `anon public` key
   - `service_role` key

## 2. Apply the database schema

Run the SQL in [supabase/migrations/20260425_init_sparklink.sql](/c:/Data/projects/dating_app/supabase/migrations/20260425_init_sparklink.sql:1).

Fastest path:

1. Open `SQL Editor` in Supabase.
2. Paste the migration file contents.
3. Run it once.

If you use the Supabase CLI instead, place the project link first and run the migration from the repo root.

## 3. Create the storage bucket

Create a public bucket named `sparklink-media`.

Recommended folder layout:

- `avatars/`
- `chat/`
- `selfies/`

Recommended starter storage policies:

- Authenticated users can upload to folders prefixed by their user id.
- Public read for approved profile photos only if you want browser-direct image URLs.
- Keep admin or backend-only writes for moderation workflows.

## 4. Configure auth providers

### Email/password

Enable Email provider in `Authentication -> Providers`.

For local development, disable email confirmation or keep the backend's current auto-confirm flow.

### Google

Enable Google provider in Supabase and add redirect URLs:

- `http://localhost:5173`
- your deployed web origin

The backend supports Google sign-in through Supabase's `signInWithIdToken`, but the web client still needs a real Google token flow instead of the current mock button behavior.

### Phone OTP

Enable Phone provider in Supabase.

Phone auth requires:

- a supported SMS provider configured in Supabase
- real phone numbers for production

The backend `/api/auth/phone/start` and `/api/auth/phone/verify` routes now use Supabase OTP methods.

## 5. Fill environment files

Backend `.env`:

```env
NODE_ENV=development
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
MINIMUM_AGE=18
CHAT_ENCRYPTION_KEY=replace-with-32-plus-random-chars
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_STORAGE_BUCKET=sparklink-media
```

Web `.env`:

```env
VITE_API_URL=http://localhost:4000/api
VITE_SOCKET_URL=http://localhost:4000
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Mobile `.env`:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:4000/api
EXPO_PUBLIC_SOCKET_URL=http://10.0.2.2:4000
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 6. Install dependencies

From the repo root:

```bash
npm install
```

This pulls in `@supabase/supabase-js` for the backend, web app, and mobile app.

## 7. Seed an admin

After the backend env is set:

```bash
npm run seed:admin -w backend
```

Optional env overrides:

```env
ADMIN_EMAIL=admin@sparklink.local
ADMIN_PASSWORD=AdminPass123!
```

## 8. Start the apps

```bash
npm run dev:backend
npm run dev:web
npm run dev:mobile
```

## 9. Migration notes

What changed:

- MongoDB is no longer the primary datastore
- Firebase Admin auth hooks were replaced with Supabase auth calls
- Backend JWT validation now trusts Supabase access tokens
- The Express API surface stays mostly the same so the UI clients can keep calling the same routes

What still deserves a second pass before production:

- wire the web Google button to a real Supabase OAuth flow
- move push notifications off the placeholder service
- add signed upload URLs for images instead of plain URL entry
- replace the in-memory random chat queue with Redis
- add automated tests around auth, swipes, and messaging
