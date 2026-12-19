import { describe, expect, it } from "vitest";
import { vouchers } from "../vouchers";

function calculateCheckoutTotals(params: {
  subtotal: number;
  isFirstOrder: boolean;
  freeshipCode?: string;
  discountCode?: string;
}) {
  const { subtotal, isFirstOrder, freeshipCode, discountCode } = params;
  const findVoucher = (code?: string) =>
    code
      ? vouchers.find((v) => v.code.toUpperCase() === code.toUpperCase()) ?? null
      : null;

  const baseShippingFee = subtotal > 2000000 ? 0 : 30000;
  const isFreeshipEligible = isFirstOrder || subtotal >= 1000000 || Boolean(freeshipCode);
  const shippingDiscount = isFreeshipEligible ? 30000 : 0;
  const finalShippingFee = Math.max(0, baseShippingFee - shippingDiscount);

  const discountVoucher = findVoucher(discountCode);
  let orderDiscount = 0;
  if (discountVoucher && subtotal >= discountVoucher.minOrder) {
    orderDiscount =
      discountVoucher.rewardType === "percentage"
        ? Math.floor((subtotal * discountVoucher.rewardValue) / 100)
        : discountVoucher.rewardValue;
  }

  return {
    finalShippingFee,
    orderDiscount,
    totalPrice: Math.max(0, subtotal + finalShippingFee - orderDiscount),
  };
}

describe("vouchers.ts — Voucher Definitions & Checkout Pricing Rules", () => {
  it("contains all expected active voucher codes", () => {
    const codes = vouchers.map((v) => v.code);
    expect(codes).toEqual(["FREESHIP", "OVERLORD50", "WELCOMENEW", "BIGSALE200"]);
  });

  it("charges 30,000 VND shipping for regular orders under 1,000,000 VND", () => {
    const res = calculateCheckoutTotals({
      subtotal: 400000,
      isFirstOrder: false,
    });
    expect(res.finalShippingFee).toBe(30000);
    expect(res.totalPrice).toBe(430000);
  });

  it("applies freeship automatically for first order or orders >= 1,000,000 VND", () => {
    expect(
      calculateCheckoutTotals({ subtotal: 350000, isFirstOrder: true }).finalShippingFee
    ).toBe(0);
    expect(
      calculateCheckoutTotals({ subtotal: 1200000, isFirstOrder: false }).finalShippingFee
    ).toBe(0);
  });

  it("applies fixed discount OVERLORD50 only when subtotal >= 500,000 VND", () => {
    const belowMin = calculateCheckoutTotals({
      subtotal: 450000,
      isFirstOrder: false,
      discountCode: "OVERLORD50",
    });
    expect(belowMin.orderDiscount).toBe(0);

    const meetsMin = calculateCheckoutTotals({
      subtotal: 600000,
      isFirstOrder: false,
      discountCode: "overlord50",
    });
    expect(meetsMin.orderDiscount).toBe(50000);
    expect(meetsMin.totalPrice).toBe(580000);
  });

  it("applies percentage discount WELCOMENEW (10%) and floors decimals", () => {
    const res = calculateCheckoutTotals({
      subtotal: 999999,
      isFirstOrder: true,
      discountCode: "WELCOMENEW",
    });
    expect(res.orderDiscount).toBe(99999);
    expect(res.totalPrice).toBe(900000);
  });

  it("applies BIGSALE200 for orders >= 2,000,000 VND with free shipping", () => {
    const res = calculateCheckoutTotals({
      subtotal: 2500000,
      isFirstOrder: false,
      discountCode: "BIGSALE200",
    });
    expect(res.finalShippingFee).toBe(0);
    expect(res.orderDiscount).toBe(200000);
    expect(res.totalPrice).toBe(2300000);
  });
});
