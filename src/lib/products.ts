import { catalog } from "./overlord";
import { productMatchesSearch } from "./search";
export interface GetProductsOptions {
  limit?: number;
  category?: string;
  maxPrice?: number;
  search?: string;
}
export async function getProducts(options: GetProductsOptions = {}) {
  const { category, maxPrice, search, limit } = options;
  const rows = (await catalog()).filter(
    (p) =>
      (!category || p.category?.slug === category) &&
      (!maxPrice || p.price <= maxPrice) &&
      (!search ||
        productMatchesSearch(p, search) ||
        p.laptop?.sku.toLowerCase() === search.toLowerCase()),
  );
  return {
    data: limit ? rows.slice(0, limit) : rows,
    error: null as string | null,
    needsSetup: false,
  };
}
export async function getProductBySlug(slug: string) {
  return {
    data: (await catalog()).find((p) => p.slug === slug) ?? null,
    error: null as string | null,
    needsSetup: false,
  };
}
