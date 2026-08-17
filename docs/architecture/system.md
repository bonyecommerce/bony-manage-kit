---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# System architecture

`@bony/manage-kit` is a server-side client SDK between source Shopify apps and Bony Manage raw event ingestion.

```text
source app transaction
  -> source app outbox (optional but recommended for durability)
  -> @bony/manage-kit
     -> validation
     -> exact JSON serialization
     -> HMAC signing
     -> timeout/retry transport
  -> POST /api/v1/ingest/events
  -> Bony Manage immutable raw event
```

The SDK does not persist data, classify lifecycle events, resolve installations, create projections, or send notifications. Generic event payloads remain app-defined JSON facts. Bony Manage owns ingestion, identity conflict handling, and downstream projections.

Owning module: `@bony/manage-kit` SDK transport boundary.

Public interface: `createBonyKit(config): BonyKit`.

UI impact: no.
