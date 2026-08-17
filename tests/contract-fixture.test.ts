import { describe, expect, it } from "vitest";
import { createBonyKit } from "../src";
import { BonyConflictError } from "../src/errors";
import { config, event } from "./helpers";
import { createMockIngestionFetch } from "./fixtures/mock-ingestion-server";

describe("local raw ingestion contract fixture", () => {
  it("verifies signed requests and models accepted, duplicate, and conflict responses", async () => {
    const mock = createMockIngestionFetch("bridge-secret");
    const kit = createBonyKit(config(mock.fetch));

    await expect(kit.events.emit(event)).resolves.toEqual({ status: "accepted", eventId: "raw-1", duplicate: false });
    await expect(kit.events.emit(event)).resolves.toEqual({ status: "duplicate", eventId: "raw-1", duplicate: true });
    await expect(kit.events.emit({ ...event, payload: { checkoutId: "different" } })).rejects.toBeInstanceOf(BonyConflictError);

    expect(mock.requests).toHaveLength(3);
    expect(mock.requests[0]?.url).toBe("https://bony.example.com/api/v1/ingest/events");
    expect(mock.requests[0]?.headers.get("x-app-id")).toBe("app-1");
  });
});
