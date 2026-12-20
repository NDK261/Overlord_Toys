"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Price } from "@/components/settings/Price";
const names: Record<string, string> = {
  waiting: "Chờ thanh toán",
  ready: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipped: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
};
const steps: Record<string, string> = {
  ready: "Xác nhận",
  confirmed: "Gửi hàng",
  shipped: "Đã giao",
};
export default function Workspace({ data: d, role, demo, admin, audit }: any) {
  const router = useRouter(),
    [msg, tell] = useState(""),
    [busy, set] = useState(false);
  useEffect(() => {
    if (d.orders?.some((x: any) => x.state === "waiting")) {
      const timer = setInterval(() => router.refresh(), 15000);
      return () => clearInterval(timer);
    }
  }, [d, router]);
  async function act(action: string, params: any) {
    set(true);
    try {
      const res = await fetch("/api/overlord", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...params }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error);
      if (action === "demo") {
        const cart = "overlord_laptop_cart";
        localStorage.setItem(
          cart + ":" + role,
          localStorage.getItem(cart) || "[]",
        );
        localStorage.setItem(
          cart,
          localStorage.getItem(cart + ":" + params.role) || "[]",
        );
        location.reload();
        return;
      }
      tell("Đã cập nhật");
      router.refresh();
    } catch (e: any) {
      tell(e.message);
    } finally {
      set(false);
    }
  }
  function form(o?: any) {
    return (
      <form
        key={o?.id || "new"}
        className="ol-line"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          act(o ? "offer" : "create", {
            id: o?.id,
            product: f.get("sku"),
            price: Number(f.get("price")),
            stock: Number(f.get("stock")),
            warranty: Number(f.get("warranty")),
            active: !!f.get("active"),
          });
        }}
      >
        {o ? (
          <b>{o.name}</b>
        ) : (
          <select name="sku">
            {d.models?.map((m: any) => (
              <option value={m.id} key={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}
        <label>
          Giá ₫
          <input
            name="price"
            type="number"
            min="1000000"
            max="1000000000"
            required
            defaultValue={o?.price}
          />
        </label>
        <label>
          Tồn
          <input
            name="stock"
            type="number"
            required
            min="0"
            max="9999"
            defaultValue={o?.stock ?? 1}
          />
        </label>
        <label>
          Bảo hành (tháng)
          <input
            name="warranty"
            required
            type="number"
            min="0"
            max="120"
            defaultValue={o?.warranty ?? 12}
          />
        </label>
        {o && (
          <label>
            <input name="active" type="checkbox" defaultChecked={o.active} />{" "}
            Đang bán
          </label>
        )}
        <button>{o ? "Lưu" : "Đăng bán"}</button>
      </form>
    );
  }
  return (
    <section className="ol-panel">
      <small>
        OVERLORD LAPTOP　 /　{" "}
        {admin ? "QUẢN TRỊ" : d.vendor ? "NHÀ BÁN" : "ĐƠN MUA"}
      </small>
      <div className="ol-row">
        <h2>
          {admin
            ? "Quản trị sàn"
            : d.vendor
              ? "Đơn cửa hàng " + d.vendor
              : "Đơn mua của tôi"}
        </h2>
        <Link href="/shop">Xem laptop ↗</Link>
      </div>
      {demo && (
        <label>
          Vai thực hành · Chỉ dùng dữ liệu mẫu　
          <select
            aria-label="Vai thực hành"
            value={role}
            onChange={(e) => act("demo", { role: e.target.value })}
          >
            {Object.entries({
              "1": "An • Người mua",
              "2": "Bình • Người mua",
              "11": "ByteHouse",
              "12": "GearHub",
              "13": "TechPort",
              "99": "Quản trị",
            }).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      <p role="status">{msg}</p>
      <fieldset disabled={busy}>
        {!d.orders?.length && !admin && (
          <p className="py-8">Chưa có đơn hàng.</p>
        )}
        {d.orders?.map((o: any, i: number) => {
          const params = {
            order: o.order_id,
            vendor: o.vendor,
            state: o.state,
          };
          return (
            <article key={o.order_id + o.vendor}>
              <div className="ol-line">
                <b>
                  #{o.order_id.slice(0, 8)} • {o.shop}
                </b>
                <strong>{names[o.state]}</strong>
                <Price amount={o.net_amount ?? o.subtotal} />
              </div>
              {o.items.map((p: any) => (
                <p key={p.name}>
                  {p.name} × {p.qty} · <Price amount={p.price} /> · BH{" "}
                  {p.months} tháng
                </p>
              ))}
              <p>
                {o.recipient} · {o.phone} · {o.address}
              </p>
              <div className="ol-row">
                <span>
                  {o.method.toUpperCase()}{" "}
                  {o.buyer && (
                    <>
                      {" "}
                      · Tổng khi đặt <Price amount={o.total} /> · Còn hiệu lực <Price amount={o.due ?? o.total} />
                    </>
                  )}
                </span>
                {o.refund > 0 && (
                  <span>
                    Hoàn mô phỏng <Price amount={o.refund} />
                  </span>
                )}
                {o.buyer &&
                  o.state === "waiting" &&
                  o.method === "sandbox" &&
                  d.orders.findIndex((s: any) => s.order_id === o.order_id) ===
                    i && (
                    <>
                      <button
                        onClick={() =>
                          act("pay", { ...params, result: "success" })
                        }
                      >
                        Thanh toán cả đơn
                      </button>
                      <button
                        onClick={() =>
                          act("pay", { ...params, result: "failure" })
                        }
                      >
                        Giả lập thất bại
                      </button>
                    </>
                  )}
                {o.buyer && o.state === "ready" && o.method !== "payos" && (
                  <button onClick={() => act("cancel", params)}>
                    Hủy đơn con
                  </button>
                )}
                {d.vendor === o.vendor && steps[o.state] && (
                  <button onClick={() => act("advance", params)}>
                    {steps[o.state]}
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {d.vendor && (
          <>
            <h2>Quản lý chào bán</h2>
            {form()}
            {d.own?.map((o: any) => form(o))}
          </>
        )}
        {admin && (
          <>
            {d.vendors.map((s: any) => (
              <div key={s.id} className="ol-line">
                <b>{s.name}</b>
                <button
                  onClick={() =>
                    act("vendor", { vendor: s.id, active: !s.active })
                  }
                >
                  {s.active ? "Đình chỉ" : "Kích hoạt"}
                </button>
              </div>
            ))}
            <details>
              <summary>Nhật ký sàn</summary>
              {audit.map((a: any) => (
                <p key={a.id}>
                  {a.happened} · {a.action} · {a.target}
                </p>
              ))}
            </details>
            <h2>Danh mục chuẩn</h2>
            {d.models.map((m: any) => (
              <div className="ol-line" key={m.id}>
                {m.name}
                <button
                  onClick={() => act("model", { id: m.id, hidden: !m.hidden })}
                >
                  {m.hidden ? "Hiển thị" : "Ẩn mẫu"}
                </button>
              </div>
            ))}
          </>
        )}
      </fieldset>
    </section>
  );
}
