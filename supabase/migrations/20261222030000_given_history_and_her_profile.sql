-- Phase D: what was given and how it went, her profile, and photos of the real bouquets.

-- The full "given" record: date, occasion, her reaction, price, florist, note, photo path.
-- given_on stays as the date alone, so older code and sorting keep working.
alter table public.bouquets
  add column given jsonb
    check (given is null or (jsonb_typeof(given) = 'object' and pg_column_size(given) < 8192));

comment on column public.bouquets.given is 'When and how it was given: {on, occasion, reaction, note, price, florist, photo}.';

-- One profile per person: her favourite colours and flowers, things to avoid, dates that matter.
create table public.her_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  profile jsonb not null default '{}'::jsonb
    check (jsonb_typeof(profile) = 'object' and pg_column_size(profile) < 32768),
  updated_at timestamptz not null default now()
);

comment on table public.her_profiles is 'What she likes, what to avoid, and dates that matter. Private to the account.';

create trigger her_profiles_touch_updated_at
before update on public.her_profiles
for each row execute function public.touch_updated_at();

alter table public.her_profiles enable row level security;

create policy "Read own profile" on public.her_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own profile" on public.her_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own profile" on public.her_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own profile" on public.her_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Photos of the real bouquets: private, each person's under a folder named by their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('given-photos', 'given-photos', false, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "Read own given photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'given-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Add own given photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'given-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Change own given photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'given-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Delete own given photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'given-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
