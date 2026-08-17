import { describe, expect, it, vi } from "vitest";
import { createBonyKit } from "../src";
import { BonyNetworkError, BonyRateLimitError, BonyServerError, BonyTimeoutError } from "../src/errors";
import { config, event, response } from "./helpers";

describe("transient failures and retries", () => {
  it("retries network failures and keeps the body and identity stable", async () => {
    const bodies: string[] = [];
    const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
      bodies.push(String(init?.body));
      if (bodies.length < 3) throw new Error("socket closed");
      return response({ accepted: true, eventId: "raw-1", duplicate: false }, 202);
    });
    const kit = createBonyKit(config(fetch, { retry: { maxAttempts: 3, baseDelayMs: 0 } }));

    await expect(kit.events.emit(event)).resolves.toEqual({ status: "accepted", eventId: "raw-1", duplicate: false });
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(new Set(bodies).size).toBe(1);
  });

  it("retries 429 and 5xx responses", async () => {
    for (const status of [429, 500]) {
      const fetch = vi.fn<typeof globalThis.fetch>()
        .mockResolvedValueOnce(response({ error: "transient" }, status))
        .mockResolvedValueOnce(response({ accepted: true, eventId: "raw-1", duplicate: false }, 202));
      const kit = createBonyKit(config(fetch, { retry: { maxAttempts: 2, baseDelayMs: 0 } }));
      await expect(kit.events.emit(event)).resolves.toMatchObject({ status: "accepted" });
      expect(fetch).toHaveBeenCalledTimes(2);
    }
  });

  it("returns typed transient errors after attempts are exhausted", async () => {
    const cases = [
      { responseStatus: 429, error: BonyRateLimitError },
      { responseStatus: 503, error: BonyServerError },
    ] as const;
    for (const testCase of cases) {
      const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => response({ error: "down" }, testCase.responseStatus));
      const kit = createBonyKit(config(fetch, { retry: { maxAttempts: 2, baseDelayMs: 0 } }));
      await expect(kit.events.emit(event)).rejects.toBeInstanceOf(testCase.error);
      expect(fetch).toHaveBeenCalledTimes(2);
    }

    const networkFetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error("offline"));
    await expect(createBonyKit(config(networkFetch)).events.emit(event)).rejects.toBeInstanceOf(BonyNetworkError);
  });

  it("times out an aborted request and retries only when configured", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    await expect(createBonyKit(config(fetch, { timeoutMs: 10, retry: { maxAttempts: 1, baseDelayMs: 0 } })).events.emit(event)).rejects.toBeInstanceOf(BonyTimeoutError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
