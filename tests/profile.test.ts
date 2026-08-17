import { describe, expect, it, vi } from "vitest";
import { createBonyKit } from "../src";
import { BonyValidationError } from "../src/errors";
import { config, response } from "./helpers";

describe("shop profile snapshots", () => {
  it("delegates a typed snapshot through generic event emission", async () => {
    let body = "";
    const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
      body = String(init?.body);
      return response({ accepted: true, eventId: "raw-profile-1", duplicate: false }, 202);
    });
    const kit = createBonyKit(config(fetch));

    await expect(kit.shop.profileSnapshot({
      eventId: "profile-1",
      occurredAt: new Date("2026-08-17T10:00:00.000Z"),
      shop: { storeId: "gid://shopify/Shop/42" },
      source: "checkout-app",
      payload: { contactEmail: "merchant@example.com", countryCode: "VN", currencyCode: "USD" },
    })).resolves.toEqual({ status: "accepted", eventId: "raw-profile-1", duplicate: false });

    expect(JSON.parse(body)).toMatchObject({ eventName: "shop.profile.snapshot", eventVersion: "1", payload: { contactEmail: "merchant@example.com" } });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid or empty snapshots before network access", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const kit = createBonyKit(config(fetch));
    const base = { eventId: "profile-1", occurredAt: "2026-08-17T10:00:00.000Z", shop: { storeId: "shop-1" }, source: "profile-app" } as const;

    await expect(kit.shop.profileSnapshot({ ...base, payload: {} })).rejects.toBeInstanceOf(BonyValidationError);
    await expect(kit.shop.profileSnapshot({ ...base, payload: { contactEmail: "not-an-email" } })).rejects.toBeInstanceOf(BonyValidationError);
    await expect(kit.shop.profileSnapshot({ ...base, payload: { countryCode: "vn" } })).rejects.toBeInstanceOf(BonyValidationError);
    await expect(kit.shop.profileSnapshot({ ...base, payload: { shopCreatedAt: "2026-08-17" } })).rejects.toBeInstanceOf(BonyValidationError);
    expect(fetch).not.toHaveBeenCalled();
  });
});
