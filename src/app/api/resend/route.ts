import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Order emails are triggered by the verified server-side order flow." },
    { status: 403 }
  );
}
