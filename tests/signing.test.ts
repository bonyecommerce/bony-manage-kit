import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { createBonyKit } from "../src";
import { config, event, response } from "./helpers";

describe("Bony Manage signing", () => {
  it("signs the exact body that is sent", async () => {
    vi.setSystemTime(new Date("2026-08-17T10:00:00.000Z"));
    let captured: { body: string; headers: Headers } | undefined;
    const fetch = vi.fn<typeof globalThis.fetch>(async (_input, init) => {
      captured = { body: String(init?.body), headers: new Headers(init?.headers) };
      return response({ accepted: true, eventId: "raw-1", duplicate: false }, 202);
    });
    const kit = createBonyKit(config(fetch));

    await kit.events.emit(event);

    expect(captured?.body).toBe(JSON.stringify(event));
    const timestamp = captured?.headers.get("x-timestamp") ?? "";
    const expected = createHmac("sha256", "bridge-secret").update(`${timestamp}.${captured?.body}`).digest("hex");
    expect(captured?.headers.get("x-signature")).toBe(expected);
    expect(captured?.headers.get("x-app-id")).toBe("app-1");
    expect(captured?.headers.get("content-type")).toBe("application/json");
  });
});
