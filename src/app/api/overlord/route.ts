import { identity, local, rpc, problem } from "@/lib/overlord";
import { NextResponse } from "next/server";
import { paymentEnabled } from "@/lib/market-payment";
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (
      !origin ||
      new URL(origin).host !== req.headers.get("host") ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      throw Error("FORBIDDEN");
    const user = await identity();
    const { action, ...data } = await req.json();
    if (
      action === "demo" &&
      local &&
      ["1", "2", "11", "12", "13", "99"].includes(data.role)
    ) {
      const r = NextResponse.json({ ok: true });
      r.cookies.set("ol_lab", data.role, {
        sameSite: "strict",
        httpOnly: true,
        path: "/",
      });
      return r;
    }
    if (action === "pay" && !paymentEnabled("sandbox")) throw Error("FORBIDDEN");
    if (
      ![
        "dashboard",
        "detail",
        "cancel",
        "pay",
        "advance",
        "create",
        "offer",
        ...(user.admin ? ["vendor", "model", "audit"] : []),
      ].includes(action)
    )
      throw Error("FORBIDDEN");
    return NextResponse.json(await rpc(user.uid, action, data));
  } catch (e) {
    return problem(e);
  }
}
