import { describe, expect, it } from "vitest";
import {
  buildProductSearchText,
  getExpandedSearchTerms,
  normalizeSearchText,
  productMatchesSearch,
  type SearchableProduct,
} from "../search";

const sampleProducts: SearchableProduct[] = [
  {
    id: "p1",
    name: "MG 1/100 RX-78-2 Gundam Ver. 3.0",
    slug: "mg-rx-78-2-gundam-ver-3",
    description: "Mô hình lắp ráp Gunpla chính hãng Bandai",
    price: 1250000,
    thumbnail_url: "/gundam.png",
    category: { name: "Gundam & Mecha", slug: "gundam-mecha" },
  },
  {
    id: "p2",
    name: "RC Drift Supercar 1:14",
    slug: "rc-drift-supercar-1-14",
    description: "Xe điều khiển từ xa tốc độ cao",
    price: 890000,
    thumbnail_url: "/rc-car.png",
    category: { name: "RC Cars", slug: "rc-car" },
  },
  {
    id: "p3",
    name: "One Piece Luffy Gear 5 Statue",
    slug: "one-piece-luffy-gear-5-statue",
    description: "Tượng nhân vật anime sưu tầm phiên bản giới hạn",
    price: 2700000,
    thumbnail_url: "/luffy.png",
    category: { name: "Anime Figures", slug: "anime-figures" },
  },
];

describe("search.ts — Bilingual & Vietnamese Diacritic Search", () => {
  it("normalizes Vietnamese accents, đ/Đ, and special characters", () => {
    expect(normalizeSearchText("Đồ Chơi Mô Hình — Lắp Ráp!")).toBe(
      "do choi mo hinh lap rap"
    );
  });

  it("expands Vietnamese keywords into English synonym groups", () => {
    const terms = getExpandedSearchTerms("xe điều khiển");
    expect(terms).toContain("xe dieu khien");
    expect(terms).toContain("rc car");
    expect(terms).toContain("car");
  });

  it("returns empty terms for blank search input", () => {
    expect(getExpandedSearchTerms("   ")).toEqual([]);
  });

  it("builds normalized searchable text from product & category fields", () => {
    const text = buildProductSearchText(sampleProducts[0]);
    expect(text).toContain("gundam");
    expect(text).toContain("mo hinh lap rap");
  });

  it("matches English products using Vietnamese accentless query", () => {
    expect(productMatchesSearch(sampleProducts[1], "xe dieu khien")).toBe(true);
    expect(productMatchesSearch(sampleProducts[0], "nguoi may")).toBe(true);
    expect(productMatchesSearch(sampleProducts[2], "tuong hai tac")).toBe(true);
  });

  it("does not falsely match unrelated products", () => {
    expect(productMatchesSearch(sampleProducts[1], "đèn ngủ 3d")).toBe(false);
  });

  it("matches all products when query is empty", () => {
    expect(productMatchesSearch(sampleProducts[0], "")).toBe(true);
  });
});
