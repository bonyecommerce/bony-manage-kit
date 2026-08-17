import { describe, expect, it, vi } from "vitest";
import { createBonyKit } from "../src";
import { config, event, response } from "./helpers";

describe("safe logging", () => {
  it("does not log secrets, signatures, bodies, or payloads", async () => {
    const messages: unknown[] = [];
    const logger = {
      warn: vi.fn((message: string, context: unknown) => messages.push([message, context])),
      error: vi.fn((message: string, context: unknown) => messages.push([message, context])),
    };
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response({ error: "temporary" }, 500));
    const kit = createBonyKit(config(fetch, { logger, retry: { maxAttempts: 2, baseDelayMs: 0 } }));

    await expect(kit.events.emit(event)).rejects.toThrow();
    const logged = JSON.stringify(messages);
    expect(logged).not.toContain("bridge-secret");
    expect(logged).not.toContain("checkout-123");
    expect(logged).not.toContain("checkout.completed");
    expect(logged).not.toContain("x-signature");
  });
});
