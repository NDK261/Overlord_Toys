import { NextResponse } from "next/server";
import { createPublicServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Dev-only helper endpoint to mark pending orders as paid during local testing.
 * Hardened against unauthorized/production access (QLDA Defect DEF-001 / Sev 1).
 */
export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Endpoint disabled in production" },
      { status: 403 }
    );
  }

  const supabase = createPublicServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin role required" }, { status: 403 });
  }

  return NextResponse.json(
    { error: "Use an individual sandbox order in the marketplace workspace." },
    { status: 403 }
  );
}

export async function GET() {
  return NextResponse.json(
    { error: "Method Not Allowed. Use authenticated admin POST in non-production only." },
    { status: 405 }
  );
}
