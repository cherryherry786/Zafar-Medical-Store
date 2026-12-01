create table if not exists public.store_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.store_settings enable row level security;
drop policy if exists store_settings_public_chat_read on public.store_settings;
create policy store_settings_public_chat_read on public.store_settings
for select to anon, authenticated using (
  key in ('store_name','opening_hours','address','phone','email','delivery_time',
          'delivery_fee','free_delivery_threshold','payment_methods','how_to_order',
          'prescription_upload','whatsapp_number')
);
drop policy if exists store_settings_admin_manage on public.store_settings;
create policy store_settings_admin_manage on public.store_settings
for all to authenticated using ((select private.is_store_admin()))
with check ((select private.is_store_admin()));
grant select on public.store_settings to anon, authenticated;
grant insert, update, delete on public.store_settings to authenticated;

create or replace view public.v_chat_products with (security_invoker = true) as
select p.name,p.slug,p.brand,p.generic_name,c.name_en as category,c.slug as category_slug,
 p.pack_size,p.price,p.discount_price,coalesce(p.discount_price,p.price) as effective_price,
 (p.stock_qty > 0) as in_stock,(p.stock_qty <= p.low_stock_threshold) as low_stock,
 p.requires_prescription as prescription_required,p.description
from public.products p join public.categories c on c.id=p.category_id
where p.is_active and c.is_active;

create or replace view public.v_chat_categories with (security_invoker = true) as
select c.slug,c.name_en,c.name_ur,count(p.id)::bigint as product_count
from public.categories c left join public.products p on p.category_id=c.id and p.is_active
where c.is_active group by c.id,c.slug,c.name_en,c.name_ur;

create or replace view public.v_chat_store_info with (security_invoker = true) as
select key,value from public.store_settings
where key in ('store_name','opening_hours','address','phone','email','delivery_time',
              'delivery_fee','free_delivery_threshold','payment_methods','how_to_order',
              'prescription_upload','whatsapp_number');

grant select on public.v_chat_products,public.v_chat_categories,public.v_chat_store_info to anon,authenticated;