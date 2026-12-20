"use client";
import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/product";
import { labels, rank } from "@/lib/ranking";
import ProductPurchaseControls from "./product/ProductPurchaseControls";
import { Price } from "./settings/Price";
export default function Advisor({ products }: { products: Product[] }) {
  const [need, choose] = useState<keyof typeof labels>("study"),
    [budget, set] = useState(13000000),
    [limit, size] = useState(5);
  const results = rank(products, need, budget, limit);
  return (
    <section className="ol-panel" id="advisor">
      <small>OVERLORD　 /　 ADVISOR</small>
      <h2>Chọn laptop theo nhu cầu</h2>
      <div className="ol-row">
        {Object.entries(labels).map(([id, label]) => (
          <button
            key={id}
            className={need === id ? "active" : ""}
            onClick={() => choose(id as keyof typeof labels)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="ol-row">
        <label className="flex-1">
          Ngân sách tối đa · {budget.toLocaleString("vi-VN")} ₫
          <input
            aria-label="Ngân sách"
            className="w-full accent-teal-300"
            type="range"
            min="5000000"
            max="60000000"
            step="500000"
            value={budget}
            onChange={(e) => set(Number(e.target.value))}
          />
        </label>
        <select
          aria-label="Số gợi ý"
          value={limit}
          onChange={(e) => size(+e.target.value)}
        >
          {[3, 5, 10].map((n) => (
            <option value={n} key={n}>
              {n} gợi ý
            </option>
          ))}
        </select>
      </div>
      {!results.length && (
        <p>Không có cấu hình phù hợp. Hãy tăng ngân sách hoặc đổi nhu cầu.</p>
      )}
      {results.map((p) => (
        <Link key={p.id} href={"/product/" + p.slug} className="ol-line">
          <b>{p.name}</b>
          <span>{p.reasons.join(" · ")}</span>
          <span>
            {p.shop} · <Price amount={p.price} />
          </span>
          <strong>{p.score.toFixed(1)} điểm ↗</strong>
        </Link>
      ))}
    </section>
  );
}
export function OfferPicker({ product: p }: { product: Product }) {
  const [id, set] = useState(p.id);
  const o = p.offers?.find((x) => x.id === id) || p.offers?.[0];
  if (!o) return null;
  return (
    <div className="ol-pick">
      <strong className="text-3xl text-teal-200">
        <Price amount={o.price} />
      </strong>
      <p>
        {o.shop} · Còn {o.stock} máy
      </p>
      <h3>So sánh nhà bán</h3>
      {p.offers?.map((x) => (
        <button
          type="button"
          key={x.id}
          className={o.id === x.id ? "active" : ""}
          onClick={() => set(x.id)}
        >
          <b>{x.shop}</b> · <Price amount={x.price} /> · BH {x.warranty} tháng ·
          Còn {x.stock}
        </button>
      ))}
      <ProductPurchaseControls
        key={id}
        product={{
          ...p,
          id: o.id,
          price: o.price,
          stock: o.stock,
          shop: o.shop,
          warranty: o.warranty,
        }}
      />
    </div>
  );
}
