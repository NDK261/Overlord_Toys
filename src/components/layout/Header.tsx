"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import CartLink from "@/components/layout/CartLink";
import UserAuthSection from "@/components/layout/UserAuthSection";
import { ProductSearchForm } from "@/components/product";
import { useAccountSettings } from "@/hooks/useAccountSettings";

const HEADER_COPY = {
  en: {
    shopAll: "Shop All",
    categories: "Categories",
    gundamScale148: "Scale 1/48",
    gundamScale1144: "Scale 1/144",
    allRcCar: "All RC Cars",
    about: "About Us",
    trackOrder: "Track Order",
    searchToys: "CPU, GPU, laptop…",
  },
  vi: {
    shopAll: "T\u1ea5t c\u1ea3 s\u1ea3n ph\u1ea9m",
    categories: "Danh m\u1ee5c",
    gundamScale148: "K\u00edch th\u01b0\u1edbc 1/48",
    gundamScale1144: "K\u00edch th\u01b0\u1edbc 1/144",
    allRcCar: "T\u1ea5t c\u1ea3 RC Car",
    about: "Gi\u1edbi thi\u1ec7u",
    trackOrder: "Theo d\u00f5i \u0111\u01a1n h\u00e0ng",
    searchToys: "Tìm laptop…",
  },
};

export default function Header() {
  const pathname = usePathname();
  const { settings } = useAccountSettings();
  const copy = HEADER_COPY[settings.shopping.language];

  const isActive = (path: string) => {
    if (path === "/shop") {
      return (
        pathname === "/shop" ||
        pathname.startsWith("/category") ||
        pathname.startsWith("/product")
      );
    }
    return pathname === path;
  };

  const getLinkClasses = (path: string) => {
    const active = isActive(path);
    return `transition-all duration-300 font-medium pb-1 ${active
        ? "text-[#6FF7E8] font-bold border-b-2 border-[#6FF7E8] shadow-[0_2px_10px_rgba(111,247,232,0.2)]"
        : "text-[#EAFAF8]/70 hover:text-[#6FF7E8]"
      }`;
  };

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-4 w-full max-w-none bg-[#06151a]/80 backdrop-blur-xl border-b border-[#6FF7E8]/10 shadow-[0_0_20px_rgba(111,247,232,0.05)] font-['Plus_Jakarta_Sans'] tracking-tight">
      <div className="flex items-center gap-6">
        <Link
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          href="/"
        >
          <div className="relative w-10 h-10 overflow-hidden rounded-md border border-[#6FF7E8]/30 shadow-[0_0_10px_rgba(111,247,232,0.2)]">
            <Image
              src="/logo_web_cropped.png"
              alt="Overlord Laptop Logo"
              fill
              className="object-cover"
            />
          </div>
          <span className="text-base sm:text-xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#6FF7E8] to-[#1F7EA1]">
            OVERLORD LAPTOP
          </span>
        </Link>
        <nav className="hidden xl:flex items-center gap-5">
          <Link className={getLinkClasses("/shop")} href="/shop">
            {copy.shopAll}
          </Link>
<Link className={getLinkClasses("/#advisor")} href="/#advisor">Gợi ý</Link>
<Link className={getLinkClasses("/market")} href="/market">Nhà bán</Link>
          <Link className={getLinkClasses("/about")} href="/about">
            {copy.about}
          </Link>

          <div className="h-6 w-px bg-[#6FF7E8]/20 mx-2" />
          <Link className={getLinkClasses("/account/orders")} href="/market">
            {copy.trackOrder}
          </Link>
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <Suspense
          fallback={
            <div className="relative hidden lg:block">
              <input
                className="bg-[#0a1f26]/50 border border-[#6FF7E8]/20 rounded-xl pl-10 pr-4 py-2 w-44 text-sm transition-all text-[#EAFAF8] placeholder:text-[#EAFAF8]/30"
                placeholder={copy.searchToys}
                type="text"
                disabled
              />
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#6FF7E8]/40 text-lg">
                search
              </span>
            </div>
          }
        >
          <ProductSearchForm
            className="relative hidden lg:block"
            inputClassName="bg-[#0a1f26]/50 border border-[#6FF7E8]/20 focus:ring-1 focus:ring-[#6FF7E8] focus:border-[#6FF7E8] rounded-xl pl-10 pr-10 py-2 w-44 text-sm transition-all text-[#EAFAF8] placeholder:text-[#EAFAF8]/30 outline-none"
            placeholderEn={HEADER_COPY.en.searchToys}
            placeholderVi={HEADER_COPY.vi.searchToys}
          />
        </Suspense>
        <div className="flex items-center gap-4">
          <CartLink />
          {process.env.NEXT_PUBLIC_SUPABASE_URL?<UserAuthSection />:<Link href="/market" className="text-xs text-teal-200">Vai mẫu</Link>}
        </div>
      </div>
    </header>
  );
}
