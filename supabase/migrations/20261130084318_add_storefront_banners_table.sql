create table public.banners (
  id text primary key default gen_random_uuid()::text,
  title text not null,
  image_url text,
  link_url text,
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.banners enable row level security;
create policy banners_public_read_active on public.banners for select to anon, authenticated
using (is_active or (select private.is_store_admin()));
create policy banners_admin_manage on public.banners for all to authenticated
using ((select private.is_store_admin())) with check ((select private.is_store_admin()));
grant select on public.banners to anon, authenticated;
grant insert, update, delete on public.banners to authenticated;