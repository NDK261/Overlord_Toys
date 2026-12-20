import { OfferPicker } from "@/components/Advisor";
import Image from "next/image";
import Link from "next/link";
import { getProductBySlug, getProducts } from "@/lib/products";
import { notFound } from "next/navigation";
import {
  AddToCartButton,
  ImageGallery,
  ProductPurchaseControls,
} from "@/components/product";
import { Price } from "@/components/settings/Price";
import { PreferenceGate } from "@/components/settings/PreferenceGate";
import { LocalizedText } from "@/components/settings/LocalizedText";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const { data: product } = await getProductBySlug(resolvedParams.slug);
  const { data: relatedResult } = await getProducts({ limit: 5 });
  const relatedProducts = relatedResult
    .filter((p) => p.id !== product?.id)
    .slice(0, 4);

  if (!product) {
    notFound();
  }

  return (
    <div className="bg-[#06151a] min-h-screen text-[#d4e5ec] font-['Inter'] selection:bg-[#6FF7E8]/30">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800&family=Inter:wght@400;500;600;700&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200');

        .text-gradient {
          background: linear-gradient(90deg, #6FF7E8 0%, #1F7EA1 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .glass-card {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(111, 247, 232, 0.1);
        }
        .glow-border:hover {
          border-color: rgba(111, 247, 232, 0.4);
          box-shadow: 0 0 25px rgba(111, 247, 232, 0.1);
        }
        .ms {
          font-family: 'Material Symbols Outlined';
          font-weight: normal; font-style: normal; font-size: 20px;
          display: inline-block; line-height: 1; text-transform: none;
          letter-spacing: normal; word-wrap: normal; white-space: nowrap; direction: ltr;
        }
      `}</style>

      {/* --- CONTENT WRAPPER --- */}
      <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-12">
        {/* Breadcrumb - Subtle & Technical */}
        <nav className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#6FF7E8]/40 mb-10 animate-fade-in">
          <Link href="/" className="hover:text-[#6FF7E8] transition-colors">
            <LocalizedText en="Reliquary Home" vi="Trang chủ" />
          </Link>
          <span className="ms text-[10px]">chevron_right</span>
          <Link href="/shop" className="hover:text-[#6FF7E8] transition-colors">
            <LocalizedText en="Laptops" vi="Cửa hàng" />
          </Link>
          <span className="ms text-[10px]">chevron_right</span>
          <span className="text-[#6FF7E8]">{product.name}</span>
        </nav>

        {/* --- MAIN SHOWCASE SECTION --- */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 mb-24 items-start">
          {/* Left: Gallery (6/12 col) */}
          <div className="lg:col-span-7 sticky top-32">
            <div className="relative">
              {/* Decorative Elements */}
              <div className="absolute -top-12 -left-12 w-64 h-64 bg-[#6FF7E8]/5 rounded-full blur-[100px] pointer-events-none" />
              <div className="absolute -bottom-12 right-0 lg:-right-12 w-64 h-64 bg-[#1F7EA1]/5 rounded-full blur-[100px] pointer-events-none" />

              <ImageGallery product={product} />
            </div>
          </div>

          {/* Right: Technical Data (5/12 col) */}
          <div className="lg:col-span-5 space-y-10 pt-4">
            {/* Header info */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6FF7E8]/10 border border-[#6FF7E8]/20">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6FF7E8] shadow-[0_0_8px_#6FF7E8]" />
                <LocalizedText
                  as="span"
                  className="text-[10px] font-bold text-[#6FF7E8] tracking-[0.2em] uppercase"
                  en="Laptop"
                  vi="Laptop"
                />
              </div>

              <h1 className="text-3xl md:text-5xl font-['Plus_Jakarta_Sans'] font-extrabold tracking-tighter leading-[1.05] text-white">
                {product.name}
              </h1>

              <p>
                {product.laptop?.brand} · {product.laptop?.sku}
              </p>
            </div>

            <p className="text-lg text-white/70">{product.description}</p>

            {/* Purchase Console */}
            <div className="glass-card rounded-2xl p-6 space-y-6">
              <OfferPicker product={product} />
            </div>
          </div>
        </section>

        {/* --- TECHNICAL SPECS SECTION (Bento Grid) --- */}
        <section className="ol-panel">
          <h2>Thông số kỹ thuật</h2>
          {Object.entries({
            "Bộ xử lý": product.laptop?.cpu,
            "Đồ họa": product.laptop?.gpu,
            RAM: product.laptop?.ram_gb + " GB",
            SSD: product.laptop?.ssd_gb + " GB",
            Pin: product.laptop?.battery_wh + " Wh",
            "Trọng lượng": product.laptop?.weight_kg + " kg",
          }).map(([k, v]) => (
            <div key={k} className="ol-line">
              {k}
              <b>{v}</b>
            </div>
          ))}
        </section>

        {/* --- RELATED LAPTOPS --- */}
        <PreferenceGate preference="productRecommendations">
          <section className="animate-fade-in-up">
            <div className="flex items-end justify-between mb-16 px-4">
              <div className="space-y-2">
                <LocalizedText
                  as="span"
                  className="text-[10px] font-black uppercase tracking-[0.4em] text-[#6FF7E8]/40"
                  en="Related Items"
                  vi="Sản phẩm liên quan"
                />
                <LocalizedText
                  as="h2"
                  className="text-3xl font-['Plus_Jakarta_Sans'] font-extrabold text-white"
                  en="Similar laptops"
                  vi="Gợi ý cho bạn"
                />
              </div>
              <Link
                href="/shop"
                className="group flex items-center gap-3 text-xs font-bold text-white/40 hover:text-[#6FF7E8] transition-all"
              >
                <LocalizedText en="Browse All" vi="Xem tất cả" />{" "}
                <span className="ms text-[14px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {relatedProducts.map((p) => (
                <Link
                  href={`/product/${p.slug}`}
                  key={p.id}
                  className="glass-card rounded-[24px] overflow-hidden group hover:shadow-[0_0_40px_rgba(111,247,232,0.1)] transition-all duration-500 block border-white/5 relative"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#0c1a1f] relative">
                    <Image
                      src={p.thumbnail_url}
                      alt={p.name}
                      fill
                      className="object-cover transform group-hover:scale-110 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#06151a] via-transparent to-transparent opacity-60" />
                  </div>

                  <div className="p-8 space-y-4">
                    <span className="text-[9px] font-black text-[#6FF7E8]/40 uppercase tracking-[0.3em]">
                      <LocalizedText en="Code:" vi="Mã:" />{" "}
                      {p.slug.split("-")[0]}
                    </span>
                    <h3 className="font-bold text-lg text-white group-hover:text-[#6FF7E8] transition-colors line-clamp-1">
                      {p.name}
                    </h3>
                    <div className="flex justify-between items-center pt-2">
                      <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-[#6FF7E8]">
                        <Price amount={p.price} />
                      </span>
                      <AddToCartButton
                        ariaLabel={`Them ${p.name} vao gio hang`}
                        className="w-10 h-10 rounded-xl border border-[#6FF7E8]/20 flex items-center justify-center group-hover:bg-[#6FF7E8] group-hover:text-[#003732] transition-all active:scale-90"
                        iconName="add"
                        preventNavigation
                        product={p}
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </PreferenceGate>
      </div>
    </div>
  );
}
