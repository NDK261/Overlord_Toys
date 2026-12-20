import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  afterAll,
} from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { rank } from "../ranking";
const db = new PGlite();
const buyer = randomUUID(),
  admin = randomUUID(),
  v1 = randomUUID(),
  v2 = randomUUID(),
  v3 = randomUUID();
async function call(action: string, data: any = {}, uid = buyer) {
  const r = await db.query<{ v: any }>("select ol_market($1,$2,$3::jsonb) v", [
    uid,
    action,
    JSON.stringify(data),
  ]);
  return r.rows[0].v;
}
const pair = [
  { offer: "O102", price: 12500000, qty: 1 },
  { offer: "O103", price: 18900000, qty: 1 },
];
function order(method = "cod", items = pair, key = randomUUID()) {
  return call("checkout", {
    method,
    items,
    key,
    name: "An",
    phone: "0900000000",
    address: "Demo",
  });
}
async function stock(id: string) {
  return (
    await db.query<{ stock: number }>(
      "select stock from ol_offers where id=$1",
      [id],
    )
  ).rows[0].stock;
}
beforeAll(async () => {
  for (const f of ["local_fixture", "overlord_market", "laptop_seed"])
    await db.exec(readFileSync("supabase/" + f + ".sql", "utf8"));
  await db.query("insert into profiles(id,role) values($1,'admin')", [admin]);
  for (const [idx, key] of [v1, v2, v3].entries())
    await db.query("update ol_vendors set owner_id=$1 where id=$2", [
      key,
      "V0" + (idx + 1),
    ]);
}, 45000);
beforeEach(async () => {
  await db.exec("begin");
});
afterEach(async () => {
  await db.exec("rollback");
});
afterAll(async () => {
  await db.close();
});
describe("Overlord Laptop • PostgreSQL", () => {
  it("01 one model, two stores", async () => {
    const data = await call("catalog");
    expect(data).toHaveLength(49);
    expect(data[0].offers.map((o: any) => o.id)).toEqual(["O102", "O101"]);
  });
  it("02 study 13M", async () => {
    const p = (await call("catalog"))
      .slice(0, 5)
      .map((m: any) => ({ ...m, ...m.offers[0] }));
    expect(rank(p, "study", 13000000).map((m) => m.score.toFixed(1))).toEqual([
      "57.8",
      "49.0",
    ]);
  });
  it("03 split COD", async () => {
    expect((await order()).total_price).toBe(31400000);
    expect(
      (await call("dashboard")).orders.map((o: any) => o.subtotal).sort(),
    ).toEqual([12500000, 18900000]);
    expect(await stock("O102")).toBe(2);
    expect(await stock("O103")).toBe(4);
  });
  it("04 reprice aborts checkout", async () => {
    await call(
      "offer",
      { id: "O102", stock: 3, price: 12900000, warranty: 12, active: true },
      v2,
    );
    await db.exec("savepoint reprice");
    await expect(order()).rejects.toThrow("PRICE_CHANGED");
    await db.exec("rollback to savepoint reprice");
    expect(await stock("O102")).toBe(3);
    expect((await db.query("select id from orders")).rows).toHaveLength(0);
  });
  it("05 last unit", async () => {
    const items = [{ offer: "O105", price: 23900000, qty: 1 }];
    await order("cod", items);
    expect(await stock("O105")).toBe(0);
    await expect(
      call(
        "checkout",
        {
          method: "cod",
          items,
          key: randomUUID(),
          name: "B",
          phone: "0900000000",
          address: "Demo",
        },
        randomUUID(),
      ),
    ).rejects.toThrow("OUT_OF_STOCK");
  });
  it("06 retry", async () => {
    const k = randomUUID();
    expect((await order("cod", pair, k)).id).toBe(
      (await order("cod", pair, k)).id,
    );
    expect(await stock("O103")).toBe(4);
  });
  it("07 failure twice", async () => {
    const o = await order("sandbox");
    for (let i = 0; i < 2; i++)
      await call("pay", { order: o.id, result: "failure" });
    expect(await stock("O102")).toBe(3);
    expect(await stock("O103")).toBe(5);
    expect((await call("dashboard")).orders.map((x: any) => [x.payment_state,x.state])).toEqual([["failed","cancelled"],["failed","cancelled"]]);
  });
  it("08 reject other seller", async () => {
    const o = await order();
    expect((await call("dashboard", {}, v1)).orders).toHaveLength(1);
    await db.exec("savepoint forbidden_read");
    await expect(call("detail", { order: o.id, vendor: "V02" }, v1)).rejects.toThrow("NOT_FOUND");
    await db.exec("rollback to savepoint forbidden_read");
    await expect(
      call("advance", { order: o.id, vendor: "V02", state: "ready" }, v1),
    ).rejects.toThrow("NOT_FOUND");
  });
  it("09 suspension", async () => {
    await order();
    await call("vendor", { vendor: "V02", active: false }, admin);
    expect((await call("catalog"))[0].offers).toHaveLength(1);
    expect((await call("dashboard")).orders).toHaveLength(2);
    expect((await call("dashboard")).orders.find((x: any) => x.vendor === "V02").items[0].price).toBe(12500000);
    await expect(call("offer", {}, v2)).rejects.toThrow("FORBIDDEN");
  });
  it("10 partial cancel twice", async () => {
    const o = await order();
    for (let i = 0; i < 2; i++)
      await call("cancel", { order: o.id, vendor: "V02" });
    expect(await stock("O102")).toBe(3);
    expect(await stock("O103")).toBe(4);
    expect((await call("dashboard")).orders.find((x: any) => x.vendor === "V02").state).toBe("cancelled");
    expect((await call("dashboard")).orders.find((x: any) => x.vendor === "V01").due).toBe(18900000);
  });
  it("11 expired", async () => {
    const o = await order("sandbox");
    await db.exec("update orders set expires_at=now()-interval '1 second'");
    await call("pay", { order: o.id, result: "success" });
    expect(await stock("O102")).toBe(3);
    expect((await call("dashboard")).orders[0].state).toBe("cancelled");
    expect((await call("dashboard")).orders[0].payment_state).toBe("failed");
  });
  it("12 independent delivery", async () => {
    const o = await order("sandbox");
    await call("pay", { order: o.id, result: "success" });
    for (const state of ["ready", "confirmed", "shipped"])
      await call("advance", { order: o.id, vendor: "V01", state }, v1);
    expect(
      (await call("dashboard")).orders.map((x: any) => x.state).sort(),
    ).toEqual(["delivered", "ready"]);
    expect((await call("dashboard")).orders.every((x: any) => x.payment_state === "paid")).toBe(true);
  });
  it("13 unique listing", async () => {
    const data = {
      product: (await call("catalog"))[0].id,
      price: 12400000,
      stock: 2,
      warranty: 24,
    };
    await call("create", data, v3);
    expect((await call("catalog"))[0].offers[0].price).toBe(12400000);
    await expect(call("create", data, v3)).rejects.toThrow("DUPLICATE");
  });
});
it("admin-only actions reject a buyer", async () => {
  await expect(call("vendor", { vendor: "V01", active: false })).rejects.toThrow("FORBIDDEN");
});
it("coupon allocation reconciles net due across seller parts", async () => {
  const o = await call("checkout", {
    method: "cod", items: pair, key: randomUUID(), name: "An", phone: "0900000000",
    address: "Demo", discount: 50000, voucher: "OVERLORD50",
  });
  expect(o.total_price).toBe(31350000);
  const result = await call("dashboard");
  const net = result.orders.reduce((sum: number, part: any) => sum + part.net_amount, 0);
  expect(net).toBe(o.total_price);
  await call("cancel", { order: o.id, vendor: "V02" });
  const remaining = (await call("dashboard")).orders.find((x: any) => x.vendor === "V01");
  expect(remaining.due).toBe(remaining.net_amount);
});
it("14 budget and 50 models", async () => {
  expect((await call("dashboard")).models).toHaveLength(50);
  const products = (await call("catalog")).map((p: any) => ({
    ...p,
    ...p.offers[0],
  }));
  for (const need of ["study", "office", "gaming", "design"] as const) {
    const list = rank(products, need, 30000000);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((p) => p.price <= 30000000)).toBe(true);
  }
});
it("15 paid sandbox partial refund", async () => {
  const o = await order("sandbox");
  await call("pay", { order: o.id, result: "success" });
  for (let i = 0; i < 2; i++)
    await call("cancel", { order: o.id, vendor: "V02" });
  expect((await call("dashboard", {}, v2)).orders[0].refund).toBe(12500000);
  expect(await stock("O102")).toBe(3);
});
it("22 zero stock", async () => {
  await call(
    "offer",
    { id: "O102", stock: 0, price: 12500000, warranty: 12, active: true },
    v2,
  );
  expect((await call("catalog"))[0].offers.map((o: any) => o.id)).toEqual([
    "O101",
  ]);
});
it("23 hidden model and history", async () => {
  await order();
  const id = (await call("catalog"))[0].id;
  for (const hidden of [true, false]) {
    await call("model", { id, hidden }, admin);
    expect((await call("catalog")).some((x: any) => x.id === id)).toBe(!hidden);
    expect((await call("dashboard", {}, v2)).orders[0].items[0].price).toBe(
      12500000,
    );
  }
});
it("PayOS verified transaction retry at RPC boundary", async () => {
  const o = await order("payos");
  const notify = () =>
    call("notify", {
      code: o.pay_code,
      amount: o.total_price,
      result: "success",
    });
  expect((await notify()).changed).toBe(true);
  expect((await notify()).changed).toBe(false);
  expect(await stock("O102")).toBe(2);
});
