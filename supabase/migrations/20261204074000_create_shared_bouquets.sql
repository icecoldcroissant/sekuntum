-- Bouquets shared with a florist. Anyone with the link can open one;
-- nobody can list them, because reads only go through get_shared_bouquet(id).
create table public.shared_bouquets (
  id text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bouquet jsonb not null
    check (jsonb_typeof(bouquet) = 'object' and pg_column_size(bouquet) < 65536),
  created_at timestamptz not null default now()
);

comment on table public.shared_bouquets is 'Read-only copies of bouquets sent to a florist, opened at /b/<id>.';

create index shared_bouquets_owner_idx on public.shared_bouquets (owner, created_at desc);

alter table public.shared_bouquets enable row level security;

create policy "Read own shares" on public.shared_bouquets
  for select to authenticated
  using ((select auth.uid()) = owner);

create policy "Share own bouquets" on public.shared_bouquets
  for insert to authenticated
  with check ((select auth.uid()) = owner);

create policy "Delete own shares" on public.shared_bouquets
  for delete to authenticated
  using ((select auth.uid()) = owner);

-- Look up one shared bouquet by its id (the link), without exposing the table.
create or replace function public.get_shared_bouquet(share_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select bouquet from public.shared_bouquets where id = share_id;
$$;

revoke all on function public.get_shared_bouquet(text) from public;
grant execute on function public.get_shared_bouquet(text) to anon, authenticated;
