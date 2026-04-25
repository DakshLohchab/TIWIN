create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  phone text unique,
  google_id text unique,
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'banned')),
  name text,
  birth_date timestamptz,
  bio text not null default '',
  interests text[] not null default '{}',
  photos jsonb not null default '[]'::jsonb,
  location_lat double precision,
  location_lng double precision,
  verification jsonb not null default '{"selfieUrl": null, "status": "unverified", "score": 0}'::jsonb,
  privacy jsonb not null default '{"visibility": "everyone", "showDistance": true, "showAge": true}'::jsonb,
  match_preferences jsonb not null default '{"minAge": 18, "maxAge": 45, "radiusKm": 50, "interestedIn": ["everyone"]}'::jsonb,
  blocked_user_ids uuid[] not null default '{}',
  device_tokens text[] not null default '{}',
  last_active_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  pair_key text not null unique,
  participant_a uuid not null references public.profiles (id) on delete cascade,
  participant_b uuid not null references public.profiles (id) on delete cascade,
  liked_by uuid[] not null default '{}',
  passed_by uuid[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'matched', 'closed')),
  matched_at timestamptz,
  last_message_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint matches_not_self check (participant_a <> participant_b)
);

create table if not exists public.random_sessions (
  id uuid primary key default gen_random_uuid(),
  participant_a uuid not null references public.profiles (id) on delete cascade,
  participant_b uuid not null references public.profiles (id) on delete cascade,
  anonymous_handles jsonb not null default '{}'::jsonb,
  reveal_requested_by uuid[] not null default '{}',
  reveal_consented_by uuid[] not null default '{}',
  identity_revealed boolean not null default false,
  status text not null default 'active' check (status in ('active', 'skipped', 'expired', 'ended')),
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint random_sessions_not_self check (participant_a <> participant_b)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_type text not null check (conversation_type in ('match', 'random')),
  match_id uuid references public.matches (id) on delete cascade,
  random_session_id uuid references public.random_sessions (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid references public.profiles (id) on delete cascade,
  type text not null default 'text' check (type in ('text', 'image')),
  encrypted_payload text not null,
  encryption jsonb not null default '{"algorithm": "aes-256-gcm-mock"}'::jsonb,
  media_url text,
  moderation_flags text[] not null default '{}',
  status text not null default 'sent' check (status in ('sent', 'delivered', 'seen')),
  delivered_at timestamptz,
  seen_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint messages_conversation_target check (
    (conversation_type = 'match' and match_id is not null and random_session_id is null)
    or
    (conversation_type = 'random' and random_session_id is not null and match_id is null)
  )
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  target_message_id uuid references public.messages (id) on delete set null,
  reason text not null check (reason in ('harassment', 'underage', 'spam', 'impersonation', 'explicit_content', 'other')),
  details text,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  action text not null default 'none' check (action in ('none', 'warning', 'suspension', 'ban')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists profiles_status_idx on public.profiles (status);
create index if not exists profiles_created_at_idx on public.profiles (created_at desc);
create index if not exists matches_participant_a_idx on public.matches (participant_a, status);
create index if not exists matches_participant_b_idx on public.matches (participant_b, status);
create index if not exists matches_matched_at_idx on public.matches (matched_at desc);
create index if not exists messages_match_idx on public.messages (match_id, created_at desc);
create index if not exists messages_random_idx on public.messages (random_session_id, created_at desc);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists matches_set_updated_at on public.matches;
create trigger matches_set_updated_at
before update on public.matches
for each row execute procedure public.set_updated_at();

drop trigger if exists random_sessions_set_updated_at on public.random_sessions;
create trigger random_sessions_set_updated_at
before update on public.random_sessions
for each row execute procedure public.set_updated_at();

drop trigger if exists messages_set_updated_at on public.messages;
create trigger messages_set_updated_at
before update on public.messages
for each row execute procedure public.set_updated_at();

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
before update on public.reports
for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.random_sessions enable row level security;
alter table public.reports enable row level security;

create policy "profiles_select_own_or_public"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or coalesce(privacy->>'visibility', 'everyone') = 'everyone'
);

create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "matches_select_participant"
on public.matches
for select
to authenticated
using (participant_a = auth.uid() or participant_b = auth.uid());

create policy "messages_select_participant"
on public.messages
for select
to authenticated
using (sender_id = auth.uid() or receiver_id = auth.uid());

create policy "random_sessions_select_participant"
on public.random_sessions
for select
to authenticated
using (participant_a = auth.uid() or participant_b = auth.uid());

create policy "reports_select_reporter_or_admin"
on public.reports
for select
to authenticated
using (
  reporter_id = auth.uid()
  or exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);
