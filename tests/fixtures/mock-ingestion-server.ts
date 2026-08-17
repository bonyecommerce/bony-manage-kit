import { createHmac, timingSafeEqual } from "node:crypto";

interface StoredEvent {
  body: string;
  eventId: string;
}

function jsonBody(body: string): Record<string, unknown> {
  return JSON.parse(body) as Record<string, unknown>;
}

export function createMockIngestionFetch(secret: string) {
  const stored = new Map<string, StoredEvent>();
  const requests: Array<{ url: string; body: string; headers: Headers }> = [];

  const fetchImplementation: typeof fetch = async (input, init) => {
    const url = String(input);
    const body = String(init?.body ?? "");
    const headers = new Headers(init?.headers);
    requests.push({ url, body, headers });
    const timestamp = headers.get("x-timestamp") ?? "";
    const actual = headers.get("x-signature") ?? "";
    const expected = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
    const actualBytes = Buffer.from(actual, "hex");
    const expectedBytes = Buffer.from(expected, "hex");
    if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return new Response(JSON.stringify({ error: "Invalid signature" }), { status: 401 });

    const parsed = jsonBody(body);
    const identity = String(parsed.eventId ?? headers.get("x-idempotency-key") ?? "");
    const previous = stored.get(identity);
    if (previous && previous.body !== body) return new Response(JSON.stringify({ accepted: false, error: "identity conflict", eventId: previous.eventId }), { status: 409 });
    if (previous) return new Response(JSON.stringify({ accepted: true, eventId: previous.eventId, duplicate: true }), { status: 200 });

    const eventId = `raw-${stored.size + 1}`;
    stored.set(identity, { body, eventId });
    return new Response(JSON.stringify({ accepted: true, eventId, duplicate: false }), { status: 202 });
  };

  return { fetch: fetchImplementation, requests };
}
