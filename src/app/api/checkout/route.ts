import { identity, rpc, problem, local } from "@/lib/overlord";
import { vouchers } from "@/lib/vouchers";
// src/app/api/checkout/route.ts
import { NextRequest, NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { PaymentFactory } from "@/lib/payment/PaymentFactory";
import { sendOrderConfirmationEmail } from "@/lib/smtp";
import { paymentEnabled } from "@/lib/market-payment";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const {
      items,
      customerInfo,
      notificationSettings,
      key,
      paymentMethod,
      vouchers: applied,
    } = await request.json();
    const actor = await identity();
    const { uid } = actor;
    if (
      local &&
      actor.role !== "1" &&
      actor.role !== "2"
    )
      throw Error("FORBIDDEN");
    if (
      !Array.isArray(items) ||
      !items.length ||
      items.length > 100 ||
      !customerInfo?.name?.trim() ||
      !customerInfo.address?.trim() ||
      !/^0[0-9]{9}$/.test(customerInfo.phone) ||
      !key ||
      !paymentEnabled(paymentMethod)
    )
      throw Error("INVALID");
    const lines = items.map(({ product, quantity }) => ({
      offer: product.id,
      qty: quantity,
      price: product.price,
    }));
    if (
      lines.some(
        (i) =>
          !Number.isInteger(i.qty) ||
          i.qty < 1 ||
          i.qty > 99 ||
          !Number.isSafeInteger(i.price),
      )
    )
      throw Error("INVALID");
    const subtotal = lines.reduce((n, i) => n + i.qty * i.price, 0);
    const voucher = vouchers.find(
      (v) =>
        v.type === "discount" &&
        v.code === applied?.discount?.toUpperCase() &&
        subtotal >= v.minOrder,
    );
    const discount = !voucher
      ? 0
      : voucher.rewardType === "percentage"
        ? Math.floor((subtotal * voucher.rewardValue) / 100)
        : voucher.rewardValue;
    const order = await rpc(uid, "checkout", {
      key,
      items: lines,
      name: customerInfo.name,
      address: customerInfo.address,
      phone: customerInfo.phone,
      email: customerInfo.email,
      method: paymentMethod,
      discount,
      voucher: voucher?.code,
    });
    if (local || paymentMethod === "sandbox" || (order.retry && (paymentMethod === "cod" || order.payment_url || order.status !== "pending")))
      return NextResponse.json({
        success: true,
        orderId: order.id,
        paymentUrl: order.payment_url,
      });
    const supabase = createAdminClient();
    const totalPrice = order.total_price;
    const shouldSendOrderUpdates = process.env.OL_EMAIL_ENABLED === "1" && notificationSettings?.orderUpdates !== false;
    // 4. Xử lý thanh toán thông qua PaymentFactory (Factory Method Pattern)
    const paymentProvider = PaymentFactory.getProvider(paymentMethod);
    const orderCode = order.pay_code;

    const paymentUrl = await paymentProvider.createPaymentLink({
      orderId: order.id,
      orderCode,
      amount: totalPrice,
      description: `Thanh toan DH #${orderCode}`,
      cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/checkout`,
      returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/success?orderId=${order.id}`,
      customerInfo: {
        name: customerInfo.name,
        email: customerInfo.email,
        phone: customerInfo.phone,
        address: customerInfo.address,
      },
      items: items.map((item: any) => ({
        name: item.product.name.slice(0, 20),
        quantity: item.quantity,
        price: item.product.price,
      })),
    });

    // Cập nhật URL thanh toán vào đơn hàng nếu có (dành cho PayOS, VNPay...)
    if (paymentUrl) {
      const { error } = await supabase
        .from("orders")
        .update({ payment_url: paymentUrl })
        .eq("id", order.id);
      if (error) throw Error(error.message);
    }

    // Send email immediately only for COD. For PayOS, the webhook will handle it when paid.
    if (shouldSendOrderUpdates && paymentMethod === "cod") {
      try {
        await sendOrderConfirmationEmail({
          to: customerInfo.email,
          orderId: order.id,
          customerName: customerInfo.name,
          shippingAddress: customerInfo.address,
          totalPrice,
          items: items.map((item: any) => ({
            name: item.product.name,
            quantity: item.quantity,
            price: item.product.price,
          })),
        });
      } catch (emailError) {
        console.error("[ORDER EMAIL ERROR]", emailError);
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      paymentUrl,
      orderUpdatesEmail: shouldSendOrderUpdates ? "enabled" : "disabled",
    });
  } catch (error) {
    return problem(error);
  }
}
