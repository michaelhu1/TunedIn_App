-- First-run setup: a new account walks through a few short pages (photo, name and bio,
-- artists, songs, genres, then connecting their music) before the app opens.
--
-- `setup_completed_at` records when someone finished that walk. Null means "not yet", and
-- the app sends them back to /setup until it is set.
--
-- Safe to apply before or after the code that uses it is deployed: the app treats a
-- missing column as "everyone has finished".

alter table public.profiles add column setup_completed_at timestamptz;

-- Everyone who already has an account has been using the app; do not send them through it.
update public.profiles set setup_completed_at = created_at;

-- The owner may set it (row-level security already limits updates to their own row). There
-- is nothing to protect here: every step is optional, so skipping ahead only costs the
-- person their own profile, which they can fill in later from Edit profile.
grant update (setup_completed_at) on public.profiles to authenticated;
