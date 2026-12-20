-- PGlite only. Never execute in a Supabase project.
create role anon; create role authenticated; create role service_role;
create table profiles(id uuid primary key, role text not null default 'user');
create table categories(id uuid primary key default gen_random_uuid(),name text,slug text unique);
create table products(id uuid primary key default gen_random_uuid(),name text,slug text unique,price bigint,stock int,category_id uuid references categories,description text,thumbnail_url text,created_at timestamptz default now());
create table orders(id uuid primary key,user_id uuid,customer_name text,customer_phone text,customer_address text,customer_email text,total_price bigint,status text,payment_method text,payment_url text,created_at timestamptz default now());
create table order_items(id uuid primary key default gen_random_uuid(),order_id uuid references orders,product_id uuid references products,quantity int,price bigint);
