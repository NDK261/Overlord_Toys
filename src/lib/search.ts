import type { Product } from "@/types/product";

export type SearchableProduct = Pick<
  Product,
  "id" | "name" | "slug" | "description" | "price" | "thumbnail_url"
> & {
  category?: {
    name?: string | null;
    slug?: string | null;
  } | null;
};

const SYNONYM_GROUPS = [
  ["laptop", "may tinh xach tay", "notebook"],
  ["gaming", "choi game", "game"],
  ["do hoa", "creator", "design"],
  ["hoc tap", "study", "sinh vien"],
  ["van phong", "office", "cong viec"],
  ["ram", "bo nho trong"],
  ["cpu", "vi xu ly", "bo xu ly"],
  ["gpu", "card do hoa", "card man hinh"],
  ["ssd", "o cung"],
  ["pin", "battery"],
].map((group) => group.map(normalizeSearchText));

export function normalizeSearchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0111/g, "d")
    .replace(/\u0110/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSearchTokens(value: string) {
  return normalizeSearchText(value)
    .split(" ")
    .filter((token) => token.length >= 3 || /^[im][3579]$/.test(token));
}

export function getExpandedSearchTerms(search: string) {
  const normalized = normalizeSearchText(search).slice(0, 80);
  if (!normalized) return [];

  const terms = new Set<string>([normalized, ...getSearchTokens(normalized)]);

  for (const group of SYNONYM_GROUPS) {
    const matched = group.some(
      (term) => terms.has(term) || (" " + normalized + " ").includes(" " + term + " ")
    );

    if (matched) {
      group.forEach((term) => terms.add(term));
    }
  }

  return Array.from(terms)
    .filter((term) => term.length >= 2)
    .sort((a, b) => b.length - a.length);
}

export function buildProductSearchText(product: SearchableProduct) {
  return normalizeSearchText(
    [
      "laptop",
      product.name,
      product.slug,
      product.description,
      product.category?.name,
      product.category?.slug,
    ]
      .filter(Boolean)
      .join(" ")
  );
}

export function productMatchesSearch(product: SearchableProduct, search: string) {
  const query = normalizeSearchText(search);
  const specific = query.replace(/\b(laptop|notebook|may tinh xach tay)\b/g, " ").trim();
  const terms = getExpandedSearchTerms(specific || query);
  if (!terms.length) return true;

  const haystack = buildProductSearchText(product);
  return terms.some((term) => haystack.includes(term));
}
