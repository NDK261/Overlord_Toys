import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "VNPay is disabled for this release" }, { status: 403 });
}

export async function GET() {
  return NextResponse.json({ error: "VNPay is disabled for this release" }, { status: 403 });
}
