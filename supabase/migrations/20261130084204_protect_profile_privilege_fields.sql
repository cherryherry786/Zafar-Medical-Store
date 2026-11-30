create or replace function public.protect_profile_privileges()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_store_admin() then
    if new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked then
      raise exception 'Only a store administrator can change profile privileges';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
create trigger protect_profile_privileges_before_update before update on public.profiles
for each row execute procedure public.protect_profile_privileges();
drop policy profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles for update to authenticated
using ((select public.is_store_admin())) with check ((select public.is_store_admin()));