-- Saved bouquets: one row per bouquet, private to the person who made it.
create table public.bouquets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bouquet jsonb not null
    check (jsonb_typeof(bouquet) = 'object' and pg_column_size(bouquet) < 65536),
  given_on timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.bouquets is 'Bouquets saved from the studio. The bouquet column holds the app''s Bouquet JSON (version 1).';

create index bouquets_user_created_idx on public.bouquets (user_id, created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger bouquets_touch_updated_at
before update on public.bouquets
for each row execute function public.touch_updated_at();

alter table public.bouquets enable row level security;

create policy "Read own bouquets" on public.bouquets
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Add own bouquets" on public.bouquets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Change own bouquets" on public.bouquets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Delete own bouquets" on public.bouquets
  for delete to authenticated
  using ((select auth.uid()) = user_id);
