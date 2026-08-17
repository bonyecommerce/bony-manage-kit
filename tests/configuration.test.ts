import { describe, expect, it, vi } from "vitest";
import { createBonyKit } from "../src";
import { BonyConfigurationError } from "../src/errors";
import { config, event, response } from "./helpers";

describe("configuration", () => {
  it("rejects missing required configuration", () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    expect(() => createBonyKit({ ...config(fetch), bridgeSecret: "" })).toThrow(BonyConfigurationError);
    expect(() => createBonyKit({ ...config(fetch), endpoint: "not-a-url" })).toThrow(BonyConfigurationError);
    expect(() => createBonyKit({ ...config(fetch), timeoutMs: 0 })).toThrow(BonyConfigurationError);
  });

  it("allows a custom fetch seam and validates responses through it", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response({ accepted: true, eventId: "raw-1", duplicate: false }, 202));
    await expect(createBonyKit(config(fetch)).events.emit(event)).resolves.toMatchObject({ eventId: "raw-1" });
    expect(fetch).toHaveBeenCalledOnce();
  });
});
