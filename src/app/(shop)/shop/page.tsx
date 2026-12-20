import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getProducts } from "@/lib/products";
import { AddToCartButton } from "@/components/product";
import { FilterSidebar } from "./FilterSidebar";
import { Price } from "@/components/settings/Price";
import {
  ShopBadge,
  ShopEmptyState,
  ShopTitleSection,
  SoldCount,
} from "./ShopLocalized";

export const dynamic = "force-dynamic";
export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const category =
    typeof resolvedParams.category === "string"
      ? resolvedParams.category
      : undefined;
  const maxPrice =
    typeof resolvedParams.maxPrice === "string"
      ? parseInt(resolvedParams.maxPrice)
      : undefined;
  const search =
    typeof resolvedParams.search === "string"
      ? resolvedParams.search.trim()
      : undefined;
  const hasSearch = Boolean(search);

  const { data: raw } = await getProducts({ category, maxPrice, search });

  const products = raw.filter(
    (p) =>
      (!resolvedParams.brand || p.laptop?.brand === resolvedParams.brand) &&
      (!resolvedParams.ram ||
        (p.laptop?.ram_gb || 0) >= Number(resolvedParams.ram)),
  );
  return (
    <div className="px-8 py-12 max-w-[1600px] mx-auto">
      <ShopTitleSection
        hasSearch={hasSearch}
        productCount={products.length}
        search={search}
      />

      <div className="flex flex-col md:flex-row gap-12">
        {/* Sidebar */}
        <Suspense
          fallback={
            <aside className="w-full md:w-64 shrink-0 animate-pulse bg-white/5 rounded-r-2xl h-[500px]" />
          }
        >
          <FilterSidebar />
        </Suspense>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {products.length === 0 ? (
            <ShopEmptyState hasSearch={hasSearch} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 grid-flow-dense">
              {products.map((p, i) => (
                <div
                  key={p.id}
                  className={`glass-card rounded-2xl overflow-hidden group glow-hover flex flex-col ${i === 1 || i === 7 ? "md:col-span-2" : ""}`}
                >
                  <Link
                    href={`/product/${p.slug}`}
                    className={`relative ${i === 1 || i === 7 ? "aspect-video" : "aspect-square"} overflow-hidden bg-surface-container-low block`}
                  >
                    <Image
                      src={p.thumbnail_url}
                      alt={p.name}
                      width={800}
                      height={800}
                      className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-700"
                    />
                    {i === 0 && (
                      <div className="absolute top-4 left-4">
                        <ShopBadge kind="inStock" />
                      </div>
                    )}
                  </Link>
                  <div className="p-4 flex flex-col flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs text-teal-200">
                        {p.shop} · {p.offers?.length} nhà bán ·{" "}
                        {p.laptop?.ram_gb} GB RAM
                      </p>
                    </div>
                    <Link href={`/product/${p.slug}`}>
                      <h3
                        className={`font-headline ${i === 1 || i === 7 ? "text-2xl" : "text-lg"} font-bold leading-tight mb-2 group-hover:text-primary-container transition-colors line-clamp-2`}
                      >
                        {p.name}
                      </h3>
                    </Link>
                    <div className="mt-auto pt-4 flex items-end justify-between">
                      <div className="flex flex-col">
                        <Price
                          amount={p.price}
                          className={`${i === 1 || i === 7 ? "text-2xl" : "text-lg"} font-headline font-extrabold text-primary tracking-tighter`}
                        />
                      </div>
                      <AddToCartButton
                        ariaLabel={`Them ${p.name} vao gio hang`}
                        className="bg-gradient-primary text-on-primary p-3 rounded-xl hover:scale-105 active:scale-95 transition-all"
                        iconName={
                          i === 7 ? "shopping_bag" : "add_shopping_cart"
                        }
                        product={p}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
