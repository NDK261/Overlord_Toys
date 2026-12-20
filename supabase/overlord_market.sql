-- Run after the existing Overlord products, categories, orders and order_items schemas.
begin;
alter table products add column if not exists laptop jsonb;
create unique index if not exists laptop_sku on products ((laptop->>'sku')) where laptop is not null;
create table if not exists ol_vendors(id text primary key, name text not null, owner_id uuid unique, active boolean default true not null);
create table if not exists ol_offers(id text primary key default gen_random_uuid()::text, vendor text references ol_vendors not null, product_id uuid references products not null, price bigint check(price between 1000000 and 1000000000) not null, stock int check(stock between 0 and 9999) not null, warranty int check(warranty between 0 and 120) not null, active boolean default true not null, unique(vendor,product_id));
alter table orders add column if not exists shipping_fee bigint default 0, add column if not exists discount_amount bigint default 0, add column if not exists voucher_code text, add column if not exists request_key uuid, add column if not exists request_body jsonb, add column if not exists pay_code bigint, add column if not exists expires_at timestamptz, add column if not exists payment_state text, add column if not exists market_due bigint;
create unique index if not exists ol_retry on orders(request_key);
create unique index if not exists ol_pay on orders(pay_code);
alter table order_items add column if not exists offer_id text references ol_offers,add column if not exists model_name text, add column if not exists warranty int;
create table if not exists ol_parts(order_id uuid references orders, vendor text references ol_vendors, subtotal bigint not null, state text not null, refund bigint default 0,primary key(order_id,vendor));
alter table ol_parts add column if not exists net_amount bigint;
create table if not exists ol_log(id bigint generated always as identity primary key, actor uuid, action text, target text, happened timestamptz default now());
alter table ol_vendors enable row level security;
alter table ol_offers enable row level security;
alter table ol_parts enable row level security;
alter table ol_log enable row level security;
revoke all on ol_vendors,ol_offers,ol_parts,ol_log from anon,authenticated;
grant select,insert,update,delete on ol_vendors,ol_offers,ol_parts,ol_log to service_role;
grant usage,select on sequence ol_log_id_seq to service_role;
-- Protect roles even if the profile table has a broad self-update policy.
create or replace function public.ol_guard_profile_role() returns trigger language plpgsql as $$
begin
 if current_user in ('anon','authenticated') then
  if tg_op='INSERT' then
   if coalesce(new.role,'user') <> 'user' then raise exception 'FORBIDDEN'; end if;
  elsif new.role is distinct from old.role then raise exception 'FORBIDDEN';
  end if;
 end if;
 return new;
end $$;
do $$ begin
 if to_regclass('public.profiles') is not null then
  execute 'drop trigger if exists ol_protect_role on public.profiles';
  execute 'create trigger ol_protect_role before insert or update on public.profiles for each row execute function public.ol_guard_profile_role()';
 end if;
end $$;
-- Existing public insert policies would bypass checkout. The server uses service_role.
revoke insert,update,delete on orders,order_items from anon,authenticated;
update ol_parts p set net_amount=coalesce(p.net_amount, floor(p.subtotal::numeric*o.total_price/nullif(o.total_price+o.discount_amount,0))::bigint)
from orders o where p.order_id=o.id and p.net_amount is null and o.request_key is not null;
update orders o set market_due=coalesce((select sum(coalesce(net_amount,subtotal)) from ol_parts where order_id=o.id and state<>'cancelled'),0),
 payment_state=case when o.status='cancelled' then 'failed' when o.status='pending' then 'pending' when o.payment_method='cod' and o.status<>'delivered' then 'cod_due' else 'paid' end
where o.request_key is not null and o.payment_state is null;
create or replace function public.ol_market(actor_id uuid, action_name text, payload jsonb)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare
 v text; shop text:=payload->>'vendor'; x jsonb; f ol_offers; ord orders; part ol_parts;
 amount bigint:=0; qty int; method text:=payload->>'method'; oid uuid:=(payload->>'order')::uuid;
 k uuid:=(payload->>'key')::uuid; state0 text; pid uuid; resp jsonb;
begin
 select id into v from ol_vendors where owner_id=actor_id and active;
 if action_name in ('vendor','model','audit') then
  if actor_id is null or not exists(select 1 from profiles where id=actor_id and role='admin') then
   raise exception 'FORBIDDEN';
  end if;
 end if;
 -- Release reservations once, either on a request or a scheduled sweep.
 for ord in select * from orders where request_key is not null and status='pending' and expires_at<=now() order by id for update loop
  update ol_offers t set stock=t.stock+i.quantity from order_items i where i.order_id=ord.id and t.id=i.offer_id;
  update ol_parts set state='cancelled' where order_id=ord.id;
  update orders set status='cancelled',payment_state='failed',market_due=0 where id=ord.id;
 end loop;
 if action_name='catalog' then
  return coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('offers',q.offers) order by p.laptop->>'sku') from products p cross join lateral (
    select jsonb_agg(to_jsonb(o)||jsonb_build_object('shop',s.name) order by o.price,o.id) offers from ol_offers o join ol_vendors s on s.id=o.vendor
    where o.product_id=p.id and o.active and s.active and o.stock>0
  ) q where p.laptop is not null and coalesce(p.laptop->>'hidden','false')='false' and q.offers is not null),'[]');
 elsif action_name='dashboard' then
  return jsonb_build_object('vendor',v,
   'models',(select jsonb_agg(jsonb_build_object('id',id,'name',name,'hidden',laptop->'hidden') order by name) from products where laptop is not null),
   'vendors',(select jsonb_agg(jsonb_build_object('id',id,'name',name,'active',active) order by id) from ol_vendors),
   'own',(select jsonb_agg(to_jsonb(o)||jsonb_build_object('name',p.name) order by p.name) from ol_offers o join products p on p.id=o.product_id where o.vendor=v),
   'orders',(select jsonb_agg(to_jsonb(t)||jsonb_build_object('buyer',b.user_id=actor_id,'method',b.payment_method,'status',b.status,'payment_state',b.payment_state,'due',case when b.user_id=actor_id then coalesce(b.market_due,b.total_price) end,'shop',s.name,'recipient',b.customer_name,'address',b.customer_address,'phone',b.customer_phone,'total',case when b.user_id=actor_id then b.total_price end,'items',(select jsonb_agg(jsonb_build_object('name',i.model_name,'price',i.price,'qty',i.quantity,'months',i.warranty)) from order_items i join ol_offers o on o.id=i.offer_id where i.order_id=t.order_id and o.vendor=t.vendor)) order by b.created_at desc) from ol_parts t join orders b on b.id=t.order_id join ol_vendors s on s.id=t.vendor where b.user_id=actor_id or v=t.vendor));
 elsif action_name='detail' then
  select * into ord from orders where id=oid;
  select * into part from ol_parts where order_id=oid and vendor=shop;
  if not found or actor_id is null or (ord.user_id is distinct from actor_id and v is distinct from shop) then raise exception 'NOT_FOUND'; end if;
  return to_jsonb(part);
 elsif action_name='checkout' then
  if actor_id is null or k is null or method is null or method not in ('cod','sandbox','payos') or coalesce(jsonb_array_length(payload->'items'),0) not between 1 and 100 then raise exception 'INVALID'; end if;
  perform pg_advisory_xact_lock(hashtext(k::text));
  select * into ord from orders where request_key=k;
  if found then
   if ord.user_id is distinct from actor_id or ord.request_body is distinct from payload then raise exception 'KEY_REUSED'; end if;
   return to_jsonb(ord)||'{"retry":true}';
  end if;
  oid:=gen_random_uuid();
  insert into orders(id,user_id,customer_name,customer_phone,customer_email,customer_address,total_price,status,payment_method,request_key,request_body,pay_code,expires_at,discount_amount,shipping_fee,voucher_code)
  values(oid,actor_id,payload->>'name',payload->>'phone',payload->>'email',payload->>'address',1,case when method='cod' then 'processing' else 'pending' end,method,k,payload,case when method='payos' then (extract(epoch from clock_timestamp())*1000)::bigint end,now()+interval '15 min',coalesce((payload->>'discount')::bigint,0),0,payload->>'voucher');
  for x in select value from jsonb_array_elements(payload->'items') order by value->>'offer' loop
   qty:=(x->>'qty')::int;
   select o.* into f from ol_offers o join ol_vendors s on s.id=o.vendor join products p on p.id=o.product_id where o.id=x->>'offer' and o.active and s.active and coalesce(p.laptop->>'hidden','false')='false' for update of o for share of s,p;
   if not found or qty is null or qty not between 1 and 99 or f.stock<qty then raise exception 'OUT_OF_STOCK';end if;
   if f.price is distinct from (x->>'price')::bigint then raise exception 'PRICE_CHANGED';end if;
   if exists(select 1 from order_items where order_id=oid and offer_id=f.id) then raise exception 'INVALID';end if;
   update ol_offers set stock=stock-qty where id=f.id;
   insert into order_items(order_id,product_id,quantity,price,offer_id,model_name,warranty) select oid,p.id,qty,f.price,f.id,p.name,f.warranty from products p where id=f.product_id;
   insert into ol_parts(order_id,vendor,subtotal,state) values(oid,f.vendor,qty*f.price,case when method='cod' then 'ready' else 'waiting' end)
     on conflict(order_id,vendor) do update set subtotal=ol_parts.subtotal+excluded.subtotal;
   amount:=amount+qty*f.price;
  end loop;
  update orders set total_price=amount-discount_amount, market_due=amount-discount_amount,
   payment_state=case when method='cod' then 'cod_due' else 'pending' end
  where id=oid and discount_amount between 0 and amount-1 returning * into ord;
  if not found then raise exception 'INVALID'; end if;
  -- Allocate the exact order discount by cumulative subtotal, avoiding rounding drift.
  with shares as (
   select vendor,subtotal, sum(subtotal) over (order by vendor) as running
   from ol_parts where order_id=oid
  )
  update ol_parts p set net_amount=p.subtotal-
   (floor(sh.running*ord.discount_amount::numeric/amount)-floor((sh.running-sh.subtotal)*ord.discount_amount::numeric/amount))::bigint
  from shares sh where p.order_id=oid and p.vendor=sh.vendor;
  if ord.id is null then raise exception 'INVALID';end if;
  resp:=to_jsonb(ord);
 elsif action_name in ('pay','notify') then
  if action_name='notify' then
   select * into ord from orders where pay_code=(payload->>'code')::bigint and total_price=(payload->>'amount')::bigint and payment_method='payos' for update;
  else
   select * into ord from orders where id=oid and user_id=actor_id and payment_method='sandbox' for update;
  end if;
  if not found then raise exception 'NOT_FOUND'; end if;
  if ord.status<>'pending' then
   if action_name='notify' and ord.payment_state='failed' then
    insert into ol_log(actor,action,target) values(null,'late_payment_review',ord.id::text);
    return '{"changed":false,"needsReconciliation":true}';
   end if;
   return '{"changed":false}';
  end if;
  if coalesce(payload->>'result','') not in ('success','failure') then raise exception 'INVALID'; end if;
  if payload->>'result'='success' then
   update orders set status='paid',payment_state='paid' where id=ord.id;
   update ol_parts set state='ready' where order_id=ord.id;
  else
   update ol_offers t set stock=t.stock+i.quantity from order_items i where i.order_id=ord.id and t.id=i.offer_id;
   update orders set status='cancelled',payment_state='failed',market_due=0 where id=ord.id;
   update ol_parts set state='cancelled' where order_id=ord.id;
  end if;
  resp:=jsonb_build_object('changed',true,'id',ord.id);
 elsif action_name in ('cancel','advance') then
  select * into ord from orders where id=oid for update;
  select * into part from ol_parts where order_id=oid and vendor=shop for update;
  if not found or actor_id is null then raise exception 'NOT_FOUND';end if;
  if action_name='cancel' then
   if ord.user_id is distinct from actor_id then raise exception 'NOT_FOUND';end if;
   if part.state='cancelled' then return '{}';end if;
   if part.state<>'ready' or ord.payment_method='payos' then raise exception 'LOCKED';end if;
   update ol_offers t set stock=t.stock+i.quantity from order_items i where i.order_id=oid and t.vendor=shop and t.id=i.offer_id;
   update ol_parts set state='cancelled',refund=case when ord.payment_method='sandbox' then coalesce(net_amount, floor(subtotal::numeric*ord.total_price/(ord.total_price+ord.discount_amount))) else 0 end where order_id=oid and vendor=shop;
  else
   if v is distinct from shop then raise exception 'NOT_FOUND';end if;
   state0:=case part.state when 'ready' then 'confirmed' when 'confirmed' then 'shipped' when 'shipped' then 'delivered' end;
   if state0 is null or part.state is distinct from payload->>'state' then raise exception 'LOCKED';end if;
   update ol_parts set state=state0 where order_id=oid and vendor=shop;
  end if;
  update orders set market_due=coalesce((select sum(coalesce(net_amount,subtotal)) from ol_parts where order_id=oid and state<>'cancelled'),0) where id=oid;
  if not exists(select 1 from ol_parts where order_id=oid and state<>'cancelled') then
    update orders set status='cancelled',payment_state=case when payment_method='sandbox' then 'refunded' else 'cancelled' end where id=oid;
  elsif not exists(select 1 from ol_parts where order_id=oid and state not in ('cancelled','delivered')) then
    update orders set status='delivered',payment_state=case when payment_method='cod' then 'paid' else payment_state end where id=oid;
  end if;
 elsif action_name in ('create','offer') then
  if v is null then raise exception 'FORBIDDEN';end if;
  if action_name='create' then
   pid:=(payload->>'product')::uuid;
   if not exists(select 1 from products where id=pid and laptop is not null) then raise exception 'NOT_FOUND';end if;
   insert into ol_offers(vendor,product_id,price,stock,warranty) values(v,pid,(payload->>'price')::bigint,(payload->>'stock')::int,(payload->>'warranty')::int) on conflict do nothing;
   if not found then raise exception 'DUPLICATE';end if;
  else
   update ol_offers set price=(payload->>'price')::bigint,stock=(payload->>'stock')::int,warranty=(payload->>'warranty')::int,active=(payload->>'active')::boolean where id=payload->>'id' and vendor=v;
   if not found then raise exception 'NOT_FOUND';end if;
  end if;
 elsif action_name='vendor' then
  update ol_vendors set active=(payload->>'active')::boolean where id=shop;
 elsif action_name='model' then
  update products set laptop=jsonb_set(laptop,'{hidden}',payload->'hidden') where id=(payload->>'id')::uuid and laptop is not null;
 elsif action_name='audit' then
  return coalesce((select jsonb_agg(t) from (select * from ol_log order by id desc limit 30)t),'[]');
 else raise exception 'INVALID'; end if;
 insert into ol_log(actor,action,target) values(actor_id,action_name,coalesce(oid::text,shop,payload->>'id',payload->>'product'));
 return coalesce(resp,'{}');
end $$;
revoke all on function public.ol_market(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.ol_market(uuid,text,jsonb) to service_role;
commit;
