import Image from "next/image";
import Link from "next/link";
import { getProducts } from "@/lib/products";

import Advisor from "@/components/Advisor";
import { labels } from "@/lib/ranking";
const mockCategories = Object.entries(labels).map(([slug, name]) => ({
  id: slug,
  slug,
  name,
}));
import { AddToCartButton } from "@/components/product";
import { Price } from "@/components/settings/Price";
import { LocalizedText } from "@/components/settings/LocalizedText";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { data: all } = await getProducts();
  const featuredProducts = all.slice(0, 8);
  const heroProduct = featuredProducts[0];

  return (
    <div className="bg-[#06151a] min-h-screen text-[#d4e5ec] font-['Inter'] selection:bg-[#6FF7E8]/30 overflow-x-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');

        .glass-card {
            background: rgba(255, 255, 255, 0.03);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .glow-hover:hover {
            box-shadow: 0 0 25px rgba(111, 247, 232, 0.15);
            transform: translateY(-4px);
        }
        .text-gradient {
            background: linear-gradient(90deg, #6FF7E8, #1F7EA1);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .bg-gradient-primary {
            background: linear-gradient(90deg, #6FF7E8, #1F7EA1);
        }
      `}</style>

      {/* --- SECTION 01: HERO --- */}
      <section className="relative w-full min-h-[640px] flex items-center px-8 md:px-20 pt-12">
        <div className="absolute inset-0 bg-gradient-to-br from-[#122227] via-[#06151a] to-[#0e1e23] z-0"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#6FF7E8]/10 blur-[120px] rounded-full z-0"></div>

        <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center w-full">
          <div className="space-y-8 animate-in fade-in slide-in-from-left duration-700">
            <div className="glass-card inline-block px-4 py-1.5 rounded-full border-[#6FF7E8]/20">
              <LocalizedText
                as="span"
                className="text-[#6FF7E8] text-xs font-bold tracking-widest uppercase"
                en="Overlord Laptop • Multi-store"
                vi="Overlord Laptop • Đa nhà bán lẻ"
              />
            </div>
            <h1 className="text-6xl md:text-8xl font-['Plus_Jakarta_Sans'] font-bold leading-tight tracking-tighter text-white">
              <LocalizedText en="Find your" vi="Chọn đúng" /> <br />
              <span className="text-gradient">
                <LocalizedText en="next laptop." vi="laptop." />
              </span>
            </h1>
            <LocalizedText
              as="p"
              className="text-xl text-white/60 max-w-lg leading-relaxed font-medium"
              en="Compare laptop specs, prices and warranties across stores."
              vi="So cấu hình, giá và bảo hành giữa các cửa hàng. Tìm máy phù hợp với nhu cầu và ngân sách."
            />
            <div className="flex flex-wrap gap-4 pt-4">
              <Link
                href="/shop"
                className="bg-gradient-primary text-[#003732] font-bold px-10 py-5 rounded-2xl shadow-lg shadow-[#6FF7E8]/20 transition-all hover:scale-105 active:scale-95 text-sm uppercase tracking-wider"
              >
                <LocalizedText en="Shop The Drop" vi="Mua ngay" />
              </Link>
              <Link
                href="#advisor"
                className="glass-card text-white font-bold px-10 py-5 rounded-2xl border-white/10 hover:bg-white/5 transition-all text-sm uppercase tracking-wider"
              >
                <LocalizedText en="View Featured laptops" vi="Gợi ý cấu hình" />
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:block animate-in fade-in zoom-in duration-1000">
            {heroProduct && (
              <div className="relative group">
                <div className="glass-card p-4 rounded-[2.5rem] transform rotate-3 scale-105 shadow-2xl relative z-20 overflow-hidden">
                  <div className="aspect-[5/4] flex items-center relative overflow-hidden rounded-3xl">
                    <Image
                      src="/laptop-study.svg"
                      width={980}
                      height={640}
                      alt="Overlord Laptop"
                      priority
                      className="w-full -rotate-6"
                    />
                  </div>
                </div>
                <div className="absolute -bottom-10 -left-10 glass-card p-8 rounded-3xl w-72 backdrop-blur-3xl z-30 shadow-2xl border-white/10">
                  <LocalizedText
                    as="p"
                    className="text-xs text-[#6FF7E8] font-black mb-2 tracking-[0.2em] uppercase"
                    en="Price comparison"
                    vi="So sánh giá"
                  />
                  <p className="font-['Plus_Jakarta_Sans'] font-bold text-white text-lg">
                    {heroProduct.name}
                  </p>
                  <LocalizedText
                    as="p"
                    className="text-sm text-white/50 mt-1 font-medium italic"
                    en="One model • Multiple offers"
                    vi="Một mẫu • Nhiều nhà bán"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      <Advisor products={all} />
      {/* --- SECTION 02: CATEGORY GRID --- */}
      <section className="py-20 px-8 md:px-20 space-y-12">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <LocalizedText
              as="h2"
              className="text-4xl font-['Plus_Jakarta_Sans'] font-bold text-gradient uppercase tracking-tight"
              en="Shop by Category"
              vi="Mua theo danh mục"
            />
            <LocalizedText
              as="p"
              className="text-white/40 font-medium"
              en="Explore by use case"
              vi="Khám phá các nhóm sản phẩm trong cửa hàng"
            />
          </div>
          <Link
            href="/shop"
            className="text-[#6FF7E8] font-bold flex items-center gap-2 hover:underline group"
          >
            <LocalizedText en="Explore All" vi="Xem tất cả" />{" "}
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">
              arrow_forward
            </span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {mockCategories.slice(0, 4).map((c, i) => {
            const icons = ["school", "work", "draw", "sports_esports"];
            const catImage = "/laptop-" + c.slug + ".svg";
            return (
              <Link
                key={c.id}
                href={`/shop?category=${c.id}`}
                className="glass-card glow-hover p-10 rounded-[2rem] transition-all duration-300 group cursor-pointer relative overflow-hidden"
              >
                {catImage && (
                  <div className="absolute inset-0 z-0">
                    <Image
                      src={catImage}
                      alt={c.name}
                      fill
                      className="object-cover opacity-10 group-hover:opacity-80 transition-all duration-500 group-hover:scale-110 blur-[2px] group-hover:blur-0"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#06151a] via-[#06151a]/50 to-transparent opacity-90"></div>
                  </div>
                )}
                <div className="space-y-6 relative z-10">
                  <div className="w-14 h-14 bg-[#6FF7E8]/10 rounded-2xl flex items-center justify-center border border-[#6FF7E8]/20 backdrop-blur-md">
                    <span className="material-symbols-outlined text-[#6FF7E8] text-3xl">
                      {icons[i % icons.length]}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-2xl font-['Plus_Jakarta_Sans'] font-bold text-white group-hover:text-[#6FF7E8] transition-colors drop-shadow-md">
                      {c.name}
                    </h3>
                    <LocalizedText
                      as="p"
                      className="text-sm text-white/60 font-medium drop-shadow-md"
                      en="Explore the collection"
                      vi="Xem cấu hình"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* --- SECTION 03: BEST SELLERS --- */}
      <section className="py-20 bg-[#0a1f26] px-8 md:px-20 space-y-16">
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <LocalizedText
            as="h2"
            className="text-5xl font-['Plus_Jakarta_Sans'] font-bold text-gradient"
            en="Featured laptops"
            vi="Laptop nổi bật"
          />
          <LocalizedText
            as="p"
            className="text-white/40 font-medium uppercase tracking-[0.3em] text-xs"
            en="Compare retailers and configurations"
            vi="Giá thấp nhất đang còn hàng"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {featuredProducts.slice(0, 4).map((product) => (
            <div
              key={product.id}
              className="glass-card glow-hover rounded-[2rem] overflow-hidden group p-4 border-white/5 bg-white/[0.02]"
            >
              <Link
                href={`/product/${product.slug}`}
                className="block relative aspect-square rounded-2xl overflow-hidden bg-black/20"
              >
                <Image
                  src={product.thumbnail_url}
                  alt={product.name}
                  fill
                  className="w-full h-full object-contain p-6 group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute top-4 left-4 bg-[#06151a] text-teal-200 text-xs px-3 py-1 rounded-full">
                  {product.laptop?.sku}
                </div>
              </Link>
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-teal-200">
                    {product.shop} · {product.warranty} tháng BH
                  </span>
                </div>
                <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-white truncate text-lg">
                  {product.name}
                </h3>
                <div className="flex items-center gap-3 mt-1">
                  <Price
                    amount={product.price}
                    className="text-2xl font-black text-[#6FF7E8]"
                  />
                </div>
                <div className="pt-2">
                  <AddToCartButton
                    product={product}
                    className="w-full bg-gradient-primary text-[#003732] py-4 rounded-xl text-xs font-black uppercase tracking-widest hover:brightness-110 transition-all active:scale-[0.98] shadow-lg shadow-[#6FF7E8]/10"
                    ariaLabel={`Add ${product.name} to cart`}
                  >
                    <LocalizedText en="Add To Cart" vi="Thêm vào giỏ" />
                  </AddToCartButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
