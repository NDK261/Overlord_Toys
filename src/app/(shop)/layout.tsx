import Link from 'next/link'
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <nav className="xl:hidden flex justify-evenly py-3 text-sm text-teal-200 bg-[#0a1f26]"><Link href="/shop">Laptop</Link><Link href="/#advisor">Gợi ý</Link><Link href="/market">Đơn & nhà bán</Link><Link href="/about">Giới thiệu</Link></nav>
      <main className="min-h-screen">
        {children}
      </main>
      <Footer />
    </>
  );
}
