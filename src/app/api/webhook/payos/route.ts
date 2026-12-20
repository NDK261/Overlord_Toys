import { rpc, problem, local } from "@/lib/overlord";
// src/app/api/webhook/payos/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyPayOSWebhookData } from "@/lib/payos";
import { sendOrderConfirmationEmail } from "@/lib/smtp";
import { paymentEnabled } from "@/lib/market-payment";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 1. Xác thực dữ liệu Webhook
    // PayOS tự động kiểm tra signature khi gọi hàm này
    if (local || !paymentEnabled("payos")) throw Error("FORBIDDEN");
    const verified = await verifyPayOSWebhookData(body);
    if (!verified || verified.code !== "00")
      return NextResponse.json({ success: false }, { status: 400 });
    const result = await rpc(null, "notify", {
      code: verified.orderCode,
      amount: verified.amount,
      result: "success",
    });
    if (result.changed && process.env.OL_EMAIL_ENABLED === "1") {
      const supabase = createAdminClient();
      const orderId = result.id;
      const { data: fullOrder } = await supabase
        .from("orders")
        .select("customer_name, customer_email, customer_address, total_price")
        .eq("id", orderId)
        .single();

      const { data: orderItems } = await supabase
        .from("order_items")
        .select("product_id, model_name, quantity, price, products(name)")
        .eq("order_id", orderId);
      if (fullOrder && fullOrder.customer_email && orderItems) {
        try {
          await sendOrderConfirmationEmail({
            to: fullOrder.customer_email,
            orderId: orderId,
            customerName: fullOrder.customer_name || "Customer",
            shippingAddress: fullOrder.customer_address || "Not provided",
            totalPrice: fullOrder.total_price,
            items: orderItems.map((item: any) => ({
              name: item.model_name || item.products?.name || "Laptop",
              quantity: item.quantity,
              price: item.price,
            })),
          });
        } catch (e) {
          console.error(e);
        }
      }
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    return problem(e);
  }
}
