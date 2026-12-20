// Tests the fresh cloud bootstrap in an isolated PostgreSQL-compatible fixture.
// The real auth/storage services are tested again on the separate Supabase project.
import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const db = new PGlite();
const buyer = randomUUID(), other = randomUUID(), admin = randomUUID();
try {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    create table auth.users (id uuid primary key,raw_user_meta_data jsonb);
    create table storage.objects (id uuid primary key default gen_random_uuid(),bucket_id text);
    alter table storage.objects enable row level security;
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth,storage to anon,authenticated,service_role;
    grant execute on function auth.uid() to anon,authenticated,service_role;
    grant select,insert,update,delete on storage.objects to authenticated,service_role;
  `);
  for(const file of ["staging_base","overlord_market","laptop_seed"]) {
    await db.exec(readFileSync("supabase/"+file+".sql","utf8"));
  }
  for(const id of [buyer,other,admin]) await db.query(
    "insert into auth.users(id,raw_user_meta_data) values($1,$2)",
    [id,JSON.stringify({full_name:"Fixture"})]
  );
  await db.query("update profiles set role='admin' where id=$1",[admin]);
  assert.equal(Number((await db.query("select count(*) as n from products")).rows[0].n),50);
  assert.equal(Number((await db.query("select count(*) as n from ol_vendors")).rows[0].n),3);
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[buyer]);
  assert.equal((await db.query("select id,role from profiles")).rows.length,1);
  await db.query("update profiles set full_name='Buyer fixture' where id=$1",[buyer]);
  await assert.rejects(db.query("update profiles set role='admin' where id=$1",[buyer]));
  await assert.rejects(db.query("select * from ol_offers"));
  await assert.rejects(db.query("select ol_market($1,'catalog','{}'::jsonb)",[buyer]));
  await assert.rejects(db.query("insert into orders(user_id,customer_name,customer_phone,customer_address,total_price,payment_method) values ($1,'test','000','test',1,'cod')",[buyer]));
  await assert.rejects(db.query("insert into storage.objects(bucket_id) values('products')"));
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[admin]);
  await db.query("insert into storage.objects(bucket_id) values('products')");
  await db.exec("reset role");
  await db.exec("set role service_role");
  const result = await db.query("select ol_market(null,'catalog','{}'::jsonb) as v");
  assert.equal(result.rows[0].v.length,49);
  const checkout = await db.query("select ol_market($1,'checkout',$2::jsonb) as v",[buyer,JSON.stringify({
    key:randomUUID(),method:"cod",name:"Buyer",phone:"0900000000",address:"Fixture",
    items:[{offer:"O102",price:12500000,qty:1}]
  })]);
  const order = checkout.rows[0].v.id;
  await db.exec("reset role");
  await db.exec("set role authenticated");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
  assert.equal((await db.query("select id from orders where id=$1",[order])).rows.length,0);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[buyer]);
  assert.equal((await db.query("select id from orders where id=$1",[order])).rows.length,1);
  assert.equal((await db.query("select id from order_items where order_id=$1",[order])).rows.length,1);
  console.log("PASS: fresh staging schema, 50 SKU, 3 vendors, profile trigger, role guard, RLS, private RPC, storage admin policy and checkout.");
} finally {
  await db.close();
}
