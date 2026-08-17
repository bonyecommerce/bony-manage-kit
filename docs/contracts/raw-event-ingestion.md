---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# Raw event ingestion contract

The SDK posts to `POST /api/v1/ingest/events` using the Bony Manage app bridge contract.

Required headers:

- `X-App-Id`
- `X-Timestamp` as milliseconds since the Unix epoch
- `X-Signature` as lowercase hexadecimal HMAC-SHA256
- `Content-Type: application/json`
- `X-Idempotency-Key` when the caller provides an idempotency key

The signature input is exactly:

```text
<timestamp>.<exact request body string>
```

The generic body is:

```json
{
  "eventId": "evt_checkout_123",
  "eventName": "checkout.completed",
  "eventVersion": "1",
  "occurredAt": "2026-08-16T10:00:00.000Z",
  "shop": { "storeId": "gid://shopify/Shop/42" },
  "source": "checkout-app",
  "payload": { "checkoutId": "chk_123" }
}
```

`eventName`, `eventVersion`, `source`, and `payload` remain app-defined. The SDK validates envelope limits and JSON compatibility but does not maintain a central event registry.

The body is serialized once per emission and reused across retries. Timestamp and signature are regenerated per attempt. Event identity is never replaced silently.

The server returns `202` for a newly accepted event and `200` for an exact duplicate. Reusing an identity with different immutable data returns `409`, which the SDK exposes as `BonyConflictError`.
