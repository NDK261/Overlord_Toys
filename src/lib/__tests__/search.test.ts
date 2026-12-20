import { describe, expect, it } from "vitest";
import {
  buildProductSearchText,
  getExpandedSearchTerms,
  normalizeSearchText,
  productMatchesSearch,
  type SearchableProduct,
} from "../search";

import { products } from "../mock-data";

const sampleProducts: SearchableProduct[] = products;

describe("search.ts — Bilingual & Vietnamese Diacritic Search", () => {
  it("normalizes Vietnamese accents, đ/Đ, and special characters", () => {
    expect(normalizeSearchText("Đồ Họa — Màn Hình Đẹp!")).toBe(
      "do hoa man hinh dep"
    );
  });

  it("expands Vietnamese keywords into English synonym groups", () => {
    const terms = getExpandedSearchTerms("máy tính xách tay");
    expect(terms).toContain("may tinh xach tay");
    expect(terms).toContain("notebook");
    expect(terms).toContain("laptop");
  });

  it("returns empty terms for blank search input", () => {
    expect(getExpandedSearchTerms("   ")).toEqual([]);
  });

  it("builds normalized searchable text from product & category fields", () => {
    const text = buildProductSearchText(sampleProducts[0]);
    expect(text).toContain("atlas");
    expect(text).toContain("study");
  });

  it("matches English products using Vietnamese accentless query", () => {
    expect(productMatchesSearch(sampleProducts[1], "van phong")).toBe(true);
    expect(productMatchesSearch(sampleProducts[0], "hoc tap")).toBe(true);
    expect(productMatchesSearch(sampleProducts[2], "do hoa")).toBe(true);
  });

  it("does not falsely match unrelated products", () => {
    expect(productMatchesSearch(sampleProducts[1], "gaming")).toBe(false);
    expect(productMatchesSearch(sampleProducts[1], "laptop gaming")).toBe(false);
    expect(productMatchesSearch(sampleProducts[3], "laptop gaming")).toBe(true);
  });

  it("matches all products when query is empty", () => {
    expect(productMatchesSearch(sampleProducts[0], "")).toBe(true);
  });
});
