-- =====================================================================
-- Facade: initial database schema (profiles, projects, image storage)
-- =====================================================================
-- How to run:
--   1. Supabase dashboard -> SQL Editor -> New query.
--   2. Paste this whole file and click "Run". It is safe to run again:
--      tables, policies, triggers and the bucket are created only if missing
--      (policies and triggers are dropped and re-created).
--   3. Authentication -> Sign In / Providers -> enable "Allow anonymous
--      sign-ins". The "Continue as guest" button needs it.
--
-- Security model: Row Level Security on every table. A user (including an
-- anonymous guest, who also has the "authenticated" role) can only read and
-- write their own rows and their own files under project-images/{user_id}/.
-- Storage paths: {user_id}/{project_id}/original.jpg, thumbnail.jpg,
-- render-{designId}.jpg
-- =====================================================================

-- ---------------------------------------------------------------------
-- profiles: one row per auth user, created automatically on sign-up
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: select own" on public.profiles;
create policy "profiles: select own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Normally the trigger below creates the row; this only allows a user to
-- recreate their own profile if it is missing.
drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles: delete own" on public.profiles;
create policy "profiles: delete own" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- Runs as the table owner (security definer) because the new user cannot
-- insert into profiles yet. search_path is empty, so every name is
-- schema-qualified. Anonymous users have no email or metadata, so
-- display_name may stay null.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- projects: one facade project; editor state lives in versioned jsonb
-- (see frontend/src/types/project.ts, projectRowSchema)
-- ---------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'Untitled facade',
  original_image_path text,
  thumbnail_path text,
  image_width integer,
  image_height integer,
  regions jsonb,
  perspective jsonb,
  scale jsonb,
  designs jsonb,
  active_design_id text,
  rate_overrides jsonb,
  settings jsonb,
  last_total numeric,
  status text not null default 'draft' check (status in ('draft', 'estimated')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Dashboard query: "my projects, most recently edited first".
create index if not exists projects_user_id_updated_at_idx
  on public.projects (user_id, updated_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

drop policy if exists "projects: select own" on public.projects;
create policy "projects: select own" on public.projects
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "projects: insert own" on public.projects;
create policy "projects: insert own" on public.projects
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "projects: update own" on public.projects;
create policy "projects: update own" on public.projects
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "projects: delete own" on public.projects;
create policy "projects: delete own" on public.projects
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- Storage: private bucket for project photos, thumbnails and AI renders.
-- Display images with signed URLs (the bucket is not public).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  false,
  15728640, -- 15 MB, in bytes
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- The first folder of the object path must be the user's own id.
drop policy if exists "project-images: select own" on storage.objects;
create policy "project-images: select own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "project-images: insert own" on storage.objects;
create policy "project-images: insert own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Update (with select + insert) is what makes `upsert: true` uploads work.
drop policy if exists "project-images: update own" on storage.objects;
create policy "project-images: update own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "project-images: delete own" on storage.objects;
create policy "project-images: delete own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'project-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
