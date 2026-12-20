import { createPublicServerSupabaseClient } from "@/lib/supabase/server";
import ProductForm from "../../new/ProductForm";
import { notFound } from "next/navigation";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createPublicServerSupabaseClient();
  const { data: product } = await supabase
    .from("products")
    .select("*, product_images(*)")
    .not("laptop", "is", null)
    .eq("id", id)
    .single();

  if (!product) {
    notFound();
  }

  return (
    <div className="p-6">
      <ProductForm initialData={product} />
    </div>
  );
}
