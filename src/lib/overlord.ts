import { createAdminClient, verifyAdmin } from "./supabase/admin";
import { createPublicServerSupabaseClient } from "./supabase/server";
import { cookies, headers } from "next/headers";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Product } from "@/types/product";

export const local =
  !process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const demoId = (id: string) =>
  "00000000-0000-4000-8000-" + id.padStart(12, "0");
const globals = globalThis as typeof globalThis & { olDB?: Promise<PGlite> };
export async function embedded(folder?: string) {
  const db = new PGlite(folder);
  const fresh =
    !(await db.query("select to_regclass('public.ol_parts') as t")).rows.some(
      (r: any) => r.t,
    );
  if (fresh) {
    await db.exec(readFileSync("supabase/local_fixture.sql", "utf8"));
  }
  await db.exec("create table if not exists profiles(id uuid primary key, role text not null default 'user')");
  await db.exec(readFileSync("supabase/overlord_market.sql", "utf8"));
  await db.query("insert into profiles(id,role) values($1,'admin') on conflict(id) do nothing", [demoId("99")]);
  if (fresh) {
    await db.exec(readFileSync("supabase/laptop_seed.sql", "utf8"));
    for (let i = 1; i <= 3; i++)
      await db.query("update ol_vendors set owner_id=$1 where id=$2", [
        demoId("1" + i),
        "V0" + i,
      ]);
  }
  return db;
}
export async function identity() {
  if (local) {
    const host = (await headers()).get("host") || "";
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))
      throw Error("LOCAL_ONLY");
    const role = (await cookies()).get("ol_lab")?.value || "1";
    return {
      uid: demoId(
        ["1", "2", "11", "12", "13", "99"].includes(role) ? role : "1",
      ),
      admin: role === "99",
      role,
    };
  }
  const {
    data: { user },
  } = await createPublicServerSupabaseClient().auth.getUser();
  if (!user) throw Error("LOGIN");
  let admin = false;
  try {
    await verifyAdmin();
    admin = true;
  } catch {}
  return { uid: user.id, admin, role: "" };
}
export async function rpc(
  uid: string | null,
  action: string,
  payload: any = {},
) {
  if (local) {
    const db = await (globals.olDB ??= embedded(
      process.env.OL_MEMORY === "1"
        ? undefined
        : process.cwd() + "/.overlord-pg",
    ));
    const r = await db.query<{ result: any }>(
      "select public.ol_market($1,$2,$3::jsonb) as result",
      [uid, action, JSON.stringify(payload)],
    );
    return r.rows[0].result;
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw Error("CONFIG");
  const { data, error } = await createAdminClient().rpc("ol_market", {
    actor_id: uid,
    action_name: action,
    payload,
  });
  if (error) throw Error(error.message);
  return data;
}
export async function catalog(): Promise<Product[]> {
  const data = await rpc(null, "catalog");
  return data.map((p: any) => {
    const best = p.offers[0];
    return {
      ...p,
      id: best.id,
      modelId: p.id,
      shop: best.shop,
      price: best.price,
      stock: best.stock,
      warranty: best.warranty,
      category: {
        name: p.laptop.group,
        slug: p.laptop.group,
        id: p.category_id,
      },
      images: [],
    };
  });
}
export function problem(e: unknown) {
  const msg = e instanceof Error ? e.message : "";
  const errors: Record<string, [number, string]> = {
    LOGIN: [401, "Vui lòng đăng nhập để tiếp tục."],
    LOCAL_ONLY: [403, "Chỉ dùng tài khoản mẫu trên localhost."],
    FORBIDDEN: [403, "Không có quyền thao tác."],
    INVALID: [422, "Dữ liệu không hợp lệ."],
    OUT_OF_STOCK: [409, "Không đủ tồn kho hoặc cửa hàng đã ngừng bán."],
    PRICE_CHANGED: [
      409,
      "Giá đã thay đổi. Hãy xóa dòng cũ và chọn lại giá mới.",
    ],
    LOCKED: [409, "Trạng thái đã thay đổi."],
    KEY_REUSED: [409, "Yêu cầu đặt hàng đã thay đổi."],
    DUPLICATE: [409, "Mẫu này đã được đăng bán."],
    NOT_FOUND: [404, "Không tìm thấy đơn hoặc chào bán."],
  };
  const [status, error] = errors[msg] || [
    500,
    "Không thể xử lý. Kiểm tra cấu hình và thử lại.",
  ];
  if (status === 500) console.error(msg);
  return Response.json(
    { error, code: errors[msg] ? msg : "SERVER" },
    { status },
  );
}
