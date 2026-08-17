import type { BonyKitConfig } from "../src/kit";

export const event = {
  eventId: "evt-1",
  eventName: "checkout.completed",
  eventVersion: "1",
  occurredAt: "2026-08-17T10:00:00.000Z",
  shop: { storeId: "gid://shopify/Shop/42" },
  source: "checkout-app",
  payload: { checkoutId: "chk_123", nested: { value: true } },
} as const;

export function response(body: unknown, status = 202): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

export function config(fetch: typeof globalThis.fetch, overrides: Partial<BonyKitConfig> = {}): BonyKitConfig {
  return {
    endpoint: "https://bony.example.com",
    appId: "app-1",
    bridgeSecret: "bridge-secret",
    fetch,
    retry: { maxAttempts: 1, baseDelayMs: 0 },
    ...overrides,
  };
}
