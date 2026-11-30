create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text not null default '',
  role text not null default 'customer' check (role in ('customer','admin')),
  is_blocked boolean not null default false,
  preferred_language text not null default 'en' check (preferred_language in ('en','ur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_profile after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_store_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and p.is_blocked = false
  );
$$;

create table public.categories (
  id text primary key,
  name_en text not null,
  name_ur text,
  slug text not null unique,
  icon text not null default 'medication',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id text primary key default gen_random_uuid()::text,
  category_id text not null references public.categories(id) on delete restrict,
  sku text unique,
  name text not null,
  slug text not null unique,
  brand text,
  generic_name text,
  description text,
  usage_dosage text,
  warnings text,
  ingredients text,
  pack_size text,
  price numeric(12,2) not null check (price >= 0),
  discount_price numeric(12,2) check (discount_price is null or (discount_price >= 0 and discount_price <= price)),
  stock_qty integer not null default 0 check (stock_qty >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  batch_number text,
  expiry_date date,
  requires_prescription boolean not null default false,
  max_qty_per_order integer not null default 10 check (max_qty_per_order > 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id text primary key default gen_random_uuid()::text,
  product_id text not null references public.products(id) on delete cascade,
  image_url text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false
);

create index products_category_active_idx on public.products(category_id, is_active);
create index products_active_created_idx on public.products(is_active, created_at desc);
create index product_images_product_sort_idx on public.product_images(product_id, sort_order);

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;

create policy profiles_read_own_or_admin on public.profiles for select to authenticated
using ((select auth.uid()) = id or (select public.is_store_admin()));
create policy profiles_update_own_basic on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id and role = 'customer' and is_blocked = false);
create policy categories_public_read_active on public.categories for select to anon, authenticated
using (is_active or (select public.is_store_admin()));
create policy categories_admin_all on public.categories for all to authenticated
using ((select public.is_store_admin())) with check ((select public.is_store_admin()));
create policy products_public_read_active on public.products for select to anon, authenticated
using ((is_active and exists(select 1 from public.categories c where c.id = category_id and c.is_active)) or (select public.is_store_admin()));
create policy products_admin_all on public.products for all to authenticated
using ((select public.is_store_admin())) with check ((select public.is_store_admin()));
create policy product_images_public_read_active on public.product_images for select to anon, authenticated
using (
  exists(select 1 from public.products p join public.categories c on c.id=p.category_id where p.id=product_id and p.is_active and c.is_active)
  or (select public.is_store_admin())
);
create policy product_images_admin_all on public.product_images for all to authenticated
using ((select public.is_store_admin())) with check ((select public.is_store_admin()));

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_images to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images to authenticated;
grant select, update on public.profiles to authenticated;

create view public.v_shop_products with (security_invoker = true) as
select p.id, p.category_id, c.name_en as category_name_en, c.name_ur as category_name_ur,
 c.slug as category_slug, p.sku, p.name, p.slug, p.brand, p.generic_name,
 p.description, p.usage_dosage, p.warnings, p.ingredients, p.pack_size,
 p.price, p.discount_price, coalesce(p.discount_price,p.price) as effective_price,
 p.stock_qty, p.low_stock_threshold, p.batch_number, p.expiry_date,
 p.requires_prescription, p.max_qty_per_order,
 (select pi.image_url from public.product_images pi where pi.product_id=p.id order by pi.is_primary desc,pi.sort_order asc limit 1) as primary_image_url,
 0::bigint as units_30d, p.created_at
from public.products p join public.categories c on c.id=p.category_id
where p.is_active and c.is_active;

create view public.v_category_counts with (security_invoker = true) as
select c.*, count(p.id)::bigint as product_count
from public.categories c left join public.products p on p.category_id=c.id and p.is_active
where c.is_active group by c.id;

create view public.v_admin_products with (security_invoker = true) as
select p.*, c.name_en as category_name_en,
 (select pi.image_url from public.product_images pi where pi.product_id=p.id order by pi.is_primary desc,pi.sort_order asc limit 1) as primary_image_url,
 (p.stock_qty <= p.low_stock_threshold) as is_low_stock,
 (p.expiry_date is not null and p.expiry_date <= current_date + 90) as is_near_expiry
from public.products p join public.categories c on c.id=p.category_id;

grant select on public.v_shop_products, public.v_category_counts to anon, authenticated;
grant select on public.v_admin_products to authenticated;

insert into public.categories (id,name_en,name_ur,slug,icon,sort_order,is_active) values
('cat-1','Pain & Fever','درد اور بخار','pain-fever','medication',1,true),
('cat-2','Cold & Flu','نزلہ اور فلو','cold-flu','pulmonology',2,true),
('cat-3','Child Care','بچوں کی صحت','child-care', 'child_care',3,true),
('cat-4','Stomach','معدہ','stomach','gastroenterology',4,true),
('cat-5','Vitamins','وٹامنز','vitamins','vital_signs',5,true),
('cat-6','Devices','طبی آلات','devices','monitor_heart',6,true),
('cat-7','First Aid','ابتدائی طبی امداد','first-aid','medical_services',7,true),
('cat-8','Skin Care','جلد کی دیکھ بھال','skin-care','dermatology',8,true),
('cat-9','Antibiotics','اینٹی بائیوٹکس','antibiotics','vaccines',9,true),
('cat-10','Respiratory','سانس کی بیماریاں','respiratory','air',10,true);