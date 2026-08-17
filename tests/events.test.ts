import { describe, expect, it, vi } from "vitest";
import { createBonyKit } from "../src";
import { BonyAuthenticationError, BonyConflictError, BonyValidationError } from "../src/errors";
import { config, event, response } from "./helpers";

describe("generic event emission", () => {
  it("returns accepted and duplicate results", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(response({ accepted: true, eventId: "raw-1", duplicate: false }, 202))
      .mockResolvedValueOnce(response({ accepted: true, eventId: "raw-1", duplicate: true }, 200));
    const kit = createBonyKit(config(fetch));

    await expect(kit.events.emit(event)).resolves.toEqual({ status: "accepted", eventId: "raw-1", duplicate: false });
    await expect(kit.events.emit(event)).resolves.toEqual({ status: "duplicate", eventId: "raw-1", duplicate: true });
  });

  it("sends an idempotency key only as a header", async () => {
    let request: RequestInit | undefined;
    const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
      request = init;
      return response({ accepted: true, eventId: "raw-1", duplicate: false }, 202);
    });
    const kit = createBonyKit(config(fetch));

    const { eventId, ...eventWithoutId } = event;
    void eventId;
    await kit.events.emit({ ...eventWithoutId, idempotencyKey: "retry-1" });

    const body = String(request?.body);
    expect(body).not.toContain("idempotencyKey");
    expect(new Headers(request?.headers).get("x-idempotency-key")).toBe("retry-1");
  });

  it("rejects invalid generic events before network access", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const kit = createBonyKit(config(fetch));

    await expect(kit.events.emit({ ...event, eventName: "" })).rejects.toBeInstanceOf(BonyValidationError);
    await expect(kit.events.emit({ ...event, payload: { value: Number.NaN } })).rejects.toBeInstanceOf(BonyValidationError);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("maps authentication, validation, and conflict responses without retrying", async () => {
    const cases = [
      { status: 401, error: BonyAuthenticationError },
      { status: 403, error: BonyAuthenticationError },
      { status: 400, error: BonyValidationError },
      { status: 409, error: BonyConflictError },
    ] as const;

    for (const testCase of cases) {
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response({ error: "request failed", eventId: "raw-1" }, testCase.status));
      const kit = createBonyKit(config(fetch));
      await expect(kit.events.emit(event)).rejects.toBeInstanceOf(testCase.error);
      expect(fetch).toHaveBeenCalledTimes(1);
    }
  });
});
