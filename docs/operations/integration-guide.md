---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# Server integration guide

Create the kit once in server-only application code. In Next.js, keep the module outside client components and do not prefix secrets with `NEXT_PUBLIC_`.

```ts
// app/lib/bony.server.ts
import { createBonyKit } from "@bony/manage-kit";

export const bony = createBonyKit({
  endpoint: process.env.BONY_MANAGE_URL!,
  appId: process.env.BONY_APP_ID!,
  bridgeSecret: process.env.BONY_BRIDGE_SECRET!,
});
```

```ts
// app/routes/webhooks.checkout.tsx or a server action
import { bony } from "../lib/bony.server";

export async function action() {
  return bony.events.emit({
    eventId: "checkout-123",
    eventName: "checkout.completed",
    eventVersion: "1",
    occurredAt: new Date(),
    shop: { storeId: "gid://shopify/Shop/42" },
    source: "checkout-app",
    payload: { checkoutId: "chk_123" },
  });
}
```

For Remix, place the kit in a `.server.ts` module and call it from a loader, action, webhook handler, or other server-only module. Do not import it from browser bundles.

## Durable delivery

When the source transaction and event must be atomic, write the event to the source app’s outbox in the same transaction. A worker can later call the SDK and mark the outbox row delivered. The SDK’s retry loop is only process-local.
