# @bony/manage-kit

`@bony/manage-kit` is a server-side SDK for sending authenticated generic raw events to Bony Manage.

It does not contain PostgreSQL code, lifecycle classification, subscriptions, ledger entries, notifications, email, or metric logic. It sends immutable raw facts to the Bony Manage ingestion endpoint.

## Requirements and installation

The package supports Node.js `>=18.17` and is published with both ESM and CommonJS entrypoints.

```bash
pnpm add @bony/manage-kit
```

### Install from GitHub

For an internal app or a package that has not been published to npm, install a tagged GitHub revision:

```bash
pnpm add github:YOUR_ORG/bony-manage-kit#v0.1.0
```

The package includes a `prepare` script that builds `dist/` when it is installed from the Git repository. Pin applications to a tag instead of `main` so dependency updates are intentional.

For production deployments, a GitHub Release tarball is more reproducible:

```bash
pnpm build
pnpm pack --pack-destination /tmp
```

Upload the generated `bony-manage-kit-0.1.0.tgz` to the `v0.1.0` GitHub Release, then install it from the release asset URL:

```bash
pnpm add https://github.com/YOUR_ORG/bony-manage-kit/releases/download/v0.1.0/bony-manage-kit-0.1.0.tgz
```

For a private repository, configure SSH access or a GitHub token in the consuming app’s CI environment. Never commit that credential or the bridge secret.

Set these server-only environment variables:

```text
BONY_MANAGE_URL=https://bony.example.com
BONY_APP_ID=your-registered-app-id
BONY_BRIDGE_SECRET=your-server-only-bridge-secret
```

Never expose `BONY_BRIDGE_SECRET` to browser code, client components, public environment variables, or Shopify app assets. Import this package only from server-side code.

## Create a kit

```ts
import { createBonyKit } from "@bony/manage-kit";

const bony = createBonyKit({
  endpoint: process.env.BONY_MANAGE_URL!,
  appId: process.env.BONY_APP_ID!,
  bridgeSecret: process.env.BONY_BRIDGE_SECRET!,
});
```

`endpoint` is the Bony Manage base URL. The SDK posts to `/api/v1/ingest/events`.

## Emit a generic event

```ts
const result = await bony.events.emit({
  eventId: "checkout-123",
  eventName: "checkout.completed",
  eventVersion: "1",
  occurredAt: new Date(),
  shop: { storeId: "gid://shopify/Shop/42" },
  source: "checkout-app",
  payload: { checkoutId: "chk_123" },
});

if (result.status === "duplicate") {
  console.log("The event was already accepted", result.eventId);
}
```

An event must provide `eventId`, `idempotencyKey`, or both. `eventId` is included in the JSON envelope. `idempotencyKey` is sent as `X-Idempotency-Key` and is not included in the payload.

The SDK does not rename or enrich `payload`; it must be JSON data.

## Send a shop profile snapshot

```ts
await bony.shop.profileSnapshot({
  eventId: "profile-123",
  occurredAt: new Date(),
  shop: { storeId: "gid://shopify/Shop/42" },
  source: "checkout-app",
  payload: {
    primaryDomain: "example.com",
    countryCode: "VN",
    timezone: "Asia/Ho_Chi_Minh",
    currencyCode: "USD",
    contactEmail: "merchant@example.com",
  },
});
```

The helper validates email addresses, uppercase two-letter country codes, uppercase three-letter currency codes, ISO timestamps, known profile fields, and requires at least one profile field. It emits `shop.profile.snapshot` version `1` through the same generic event transport.

## Authentication and retries

Each request includes `X-App-Id`, `X-Timestamp`, `X-Signature`, `Content-Type`, and `X-Idempotency-Key` when configured. The signature is lowercase HMAC-SHA256 over `<timestamp>.<exact request body>`.

The default policy is a 10-second timeout and 3 total attempts with 100 ms exponential backoff. The SDK retries network failures, timeouts, HTTP 429, and HTTP 5xx only. It does not retry authentication failures, validation failures, malformed requests, or identity conflicts.

Retries are process-local and are not durable across restarts. If an event cannot be lost, persist it in the source app’s own outbox first:

```text
source app transaction
  -> source app outbox
  -> @bony/manage-kit
  -> Bony Manage raw event ingestion
```

## Errors

The SDK exposes typed errors including `BonyConfigurationError`, `BonyValidationError`, `BonyAuthenticationError`, `BonyConflictError`, `BonyRateLimitError`, `BonyServerError`, `BonyNetworkError`, and `BonyTimeoutError`.

`BonyConflictError` means an existing event identity was reused with different immutable event data. The error may include the server’s event identifier. Callers should inspect the error rather than retrying with a new identity.

## Runtime and logging

Pass an injectable `fetch` implementation in tests or specialized server runtimes. Optional logging receives only safe primitive metadata about attempts and statuses. The SDK never logs bridge secrets, signatures, raw payloads, or full authorization headers.
