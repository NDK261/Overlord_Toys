-- Bootstrap only an empty, separate Supabase project for Overlord Laptop.
-- Supabase provides the auth, storage, anon, authenticated, service_role objects.
-- Run overlord_market.sql and laptop_seed.sql after this migration.
begin;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, role text not null default 'user' check (role in ('user','admin')),
 phone text, address text, avatar_url text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(),
 name text not null, slug text not null unique
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(),
 name text not null, slug text not null unique, description text,
 price bigint not null check(price>=0), stock integer not null check(stock>=0),
 category_id uuid not null references public.categories(id),
 thumbnail_url text, laptop jsonb, created_at timestamptz not null default now()
);
create table if not exists public.product_images (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 url text not null, display_order integer default 0, created_at timestamptz default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete set null,
 customer_name text not null, customer_phone text not null, customer_address text not null, customer_email text,
 total_price bigint not null check(total_price>=0), status text not null default 'pending',
 payment_method text not null, payment_url text, created_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete restrict,
 quantity integer not null check(quantity>0), price bigint not null check(price>=0),
 created_at timestamptz not null default now()
);

create index if not exists idx_order_user on public.orders(user_id);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_product_images_product on public.product_images(product_id);

create or replace function public.ol_create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.profiles(id,full_name)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name','Người dùng'))
 on conflict(id) do nothing;
 return new;
end
$$;
drop trigger if exists ol_auth_user_created on auth.users;
create trigger ol_auth_user_created after insert on auth.users
 for each row execute function public.ol_create_profile();
revoke all on function public.ol_create_profile() from public,anon,authenticated;

-- Read-only role check for policies, independent of user-editable metadata.
create or replace function public.ol_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin')
$$;
revoke all on function public.ol_is_admin() from public;
grant execute on function public.ol_is_admin() to anon,authenticated,service_role;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.profiles,public.orders,public.order_items from public,anon,authenticated;
revoke all on public.products,public.categories,public.product_images from public,anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.categories,public.products,public.product_images to anon,authenticated;
grant select on public.orders,public.order_items to authenticated;
grant select,insert,update,delete on public.profiles,public.categories,public.products,
 public.product_images,public.orders,public.order_items to service_role;

drop policy if exists ol_self_profile_read on public.profiles;
create policy ol_self_profile_read on public.profiles for select to authenticated using(auth.uid()=id);
drop policy if exists ol_self_profile_insert on public.profiles;
create policy ol_self_profile_insert on public.profiles for insert to authenticated with check(auth.uid()=id and role='user');
drop policy if exists ol_self_profile_update on public.profiles;
create policy ol_self_profile_update on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);

drop policy if exists ol_categories_read on public.categories;
create policy ol_categories_read on public.categories for select to anon,authenticated using(true);
drop policy if exists ol_products_read on public.products;
create policy ol_products_read on public.products for select to anon,authenticated
 using(coalesce(laptop->>'hidden','false')='false' or public.ol_is_admin());
drop policy if exists ol_images_read on public.product_images;
create policy ol_images_read on public.product_images for select to anon,authenticated
 using(exists(select 1 from public.products p where p.id=product_id));

drop policy if exists ol_order_self_read on public.orders;
create policy ol_order_self_read on public.orders for select to authenticated using(user_id=auth.uid());
drop policy if exists ol_order_item_self_read on public.order_items;
create policy ol_order_item_self_read on public.order_items for select to authenticated
 using(exists(select 1 from public.orders o where o.id=order_id and o.user_id=auth.uid()));

-- Product image uploads use the Supabase Storage API; only admins may upload.
drop policy if exists ol_product_image_upload on storage.objects;
create policy ol_product_image_upload on storage.objects for insert to authenticated
 with check(bucket_id='products' and public.ol_is_admin());
drop policy if exists ol_product_image_read_admin on storage.objects;
create policy ol_product_image_read_admin on storage.objects for select to authenticated
 using(bucket_id='products' and public.ol_is_admin());
drop policy if exists ol_product_image_update on storage.objects;
create policy ol_product_image_update on storage.objects for update to authenticated
 using(bucket_id='products' and public.ol_is_admin())
 with check(bucket_id='products' and public.ol_is_admin());
drop policy if exists ol_product_image_delete on storage.objects;
create policy ol_product_image_delete on storage.objects for delete to authenticated
 using(bucket_id='products' and public.ol_is_admin());

commit;
