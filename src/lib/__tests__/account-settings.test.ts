import { describe, expect, it } from "vitest";
import {
  DEFAULT_ACCOUNT_SETTINGS,
  VND_TO_USD_RATE,
  formatAccountPrice,
  getAccountSettingsStorageKey,
  parseAccountSettings,
  sanitizeAccountSettings,
} from "../account-settings";

describe("account-settings.ts — Localization, Currency & Storage Sanitization", () => {
  it("generates per-user localStorage keys with guest fallback", () => {
    expect(getAccountSettingsStorageKey("user-123")).toBe("account_settings:user-123");
    expect(getAccountSettingsStorageKey(null)).toBe("account_settings:guest");
  });

  it("formats VND for Vietnamese and converts to USD for English", () => {
    expect(formatAccountPrice(2700000, "en")).toBe("$108.00");
    expect(formatAccountPrice(VND_TO_USD_RATE, "en")).toBe("$1.00");
    expect(formatAccountPrice(2700000, "vi")).toMatch(/2[.,]700[.,]000 VND/);
  });

  it("migrates legacy currency preference (VND -> vi, USD -> en)", () => {
    const viMigrated = sanitizeAccountSettings({
      shopping: { currency: "VND", defaultPaymentMethod: "cod" },
    });
    expect(viMigrated.shopping.language).toBe("vi");
    expect(viMigrated.shopping.defaultPaymentMethod).toBe("cod");

    const enMigrated = sanitizeAccountSettings({
      shopping: { currency: "USD" },
    });
    expect(enMigrated.shopping.language).toBe("en");
  });

  it("falls back safely to defaults on malformed JSON or invalid types", () => {
    expect(parseAccountSettings("{broken json")).toBeNull();
    expect(sanitizeAccountSettings("not-an-object")).toEqual(DEFAULT_ACCOUNT_SETTINGS);
    const sanitized = sanitizeAccountSettings({
      notifications: { orderUpdates: "yes" },
      shopping: { language: "jp", defaultPaymentMethod: "crypto" },
    });
    expect(sanitized.notifications.orderUpdates).toBe(true);
    expect(sanitized.shopping.language).toBe("en");
    expect(sanitized.shopping.defaultPaymentMethod).toBe("payos");
  });
});
