export const publicPaymentMode =
  !process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? "sandbox"
    : process.env.NEXT_PUBLIC_OL_PAYMENT_MODE === "sandbox"
      ? "sandbox"
      : process.env.NEXT_PUBLIC_OL_PAYMENT_MODE === "payos"
        ? "payos"
        : "cod";

export function paymentEnabled(method: string) {
  return method === "cod" || (publicPaymentMode !== "cod" && method === publicPaymentMode);
}
