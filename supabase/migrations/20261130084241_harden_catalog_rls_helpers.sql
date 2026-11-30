create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create or replace function private.is_store_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and p.is_blocked = false
  );
$$;
grant execute on function private.is_store_admin() to anon, authenticated;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure private.handle_new_user();

create or replace function private.protect_profile_privileges()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_store_admin() then
    if new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked then
      raise exception 'Only a store administrator can change profile privileges';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function private.protect_profile_privileges() from public, anon, authenticated;
drop trigger protect_profile_privileges_before_update on public.profiles;
create trigger protect_profile_privileges_before_update before update on public.profiles
for each row execute procedure private.protect_profile_privileges();

drop policy profiles_read_own_or_admin on public.profiles;
create policy profiles_read_own_or_admin on public.profiles for select to authenticated
using ((select auth.uid()) = id or (select private.is_store_admin()));
drop policy profiles_update_own_basic on public.profiles;
create policy profiles_update_own_basic on public.profiles for update to authenticated
using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles for update to authenticated
using ((select private.is_store_admin())) with check ((select private.is_store_admin()));

drop policy categories_admin_all on public.categories;
create policy categories_admin_all on public.categories for all to authenticated
using ((select private.is_store_admin())) with check ((select private.is_store_admin()));
drop policy categories_public_read_active on public.categories;
create policy categories_public_read_active on public.categories for select to anon, authenticated
using (is_active or (select private.is_store_admin()));

drop policy products_admin_all on public.products;
create policy products_admin_all on public.products for all to authenticated
using ((select private.is_store_admin())) with check ((select private.is_store_admin()));
drop policy products_public_read_active on public.products;
create policy products_public_read_active on public.products for select to anon, authenticated
using ((is_active and exists(select 1 from public.categories c where c.id = category_id and c.is_active)) or (select private.is_store_admin()));

drop policy product_images_admin_all on public.product_images;
create policy product_images_admin_all on public.product_images for all to authenticated
using ((select private.is_store_admin())) with check ((select private.is_store_admin()));
drop policy product_images_public_read_active on public.product_images;
create policy product_images_public_read_active on public.product_images for select to anon, authenticated
using (exists(select 1 from public.products p join public.categories c on c.id=p.category_id where p.id=product_id and p.is_active and c.is_active) or (select private.is_store_admin()));