"use client";
import { useSearchParams } from "next/navigation";
import { labels } from "@/lib/ranking";
export function FilterSidebar() {
  const q = useSearchParams();
  return (
    <aside className="md:w-60 shrink-0">
      <form action="/shop" className="ol-filter">
        <h3>Lọc cấu hình</h3>
        <input
          placeholder="Tên, CPU, GPU…"
          name="search"
          defaultValue={q.get("search") || ""}
        />
        <select name="category" defaultValue={q.get("category") || ""}>
          <option value="">Mọi phân khúc</option>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select name="brand" defaultValue={q.get("brand") || ""}>
          <option value="">Tất cả hãng</option>
          {["Atlas", "Nova", "Orbit"].map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <select name="ram" defaultValue={q.get("ram") || ""}>
          <option value="">Mọi dung lượng</option>
          {[8, 16, 32].map((v) => (
            <option value={v} key={v}>
              RAM từ {v} GB
            </option>
          ))}
        </select>
        <input
          type="number"
          name="maxPrice"
          min="0"
          placeholder="Giá tối đa (₫)"
          defaultValue={q.get("maxPrice") || ""}
        />
        <button>Áp dụng</button>
        <a href="/shop">Xóa bộ lọc</a>
      </form>
    </aside>
  );
}
