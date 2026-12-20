import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
const db=new PGlite()
for(const f of ['local_fixture','overlord_market','laptop_seed'])await db.exec(readFileSync('supabase/'+f+'.sql','utf8'))
const id=randomUUID()
const order=(await db.query("select ol_market($1,'checkout',$2::jsonb) as result",[id,JSON.stringify({key:randomUUID(),method:'cod',name:'An',phone:'0900000000',address:'Demo',items:[{offer:'O102',price:12500000,qty:1}]})])).rows[0].result
const snapshot=await db.dumpDataDir()
await db.close()
const t=performance.now()
const restored=new PGlite({loadDataDir:snapshot})
const r=await restored.query('select id,total_price from orders where user_id=$1',[id])
assert.equal(r.rows[0].id,order.id)
assert.equal(r.rows[0].total_price,12500000)
assert.equal((await restored.query('select count(*) as n from products')).rows[0].n,50)
console.log('PostgreSQL PGlite restore and check order + 50 models PASS',Math.round(performance.now()-t),'ms. Application startup and remote Supabase excluded.')
await restored.close()
