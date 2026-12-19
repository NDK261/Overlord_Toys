import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../route";

vi.mock("@/lib/supabase/server", () => ({
  createPublicServerSupabaseClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    },
    from: vi.fn(),
  })),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

describe("/api/dev/force-paid — Security Hardening (DEF-001 / Sev 1)", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    vi.stubEnv("NODE_ENV", originalEnv ?? "test");
  });

  it("rejects GET requests with 405 Method Not Allowed", async () => {
    const res = await GET();
    expect(res.status).toBe(405);
  });

  it("blocks POST completely in production with 403 Forbidden", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const res = await POST();
    expect(res.status).toBe(403);
  });

  it("rejects unauthenticated POST in non-production with 401 Unauthorized", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const res = await POST();
    expect(res.status).toBe(401);
  });
});
