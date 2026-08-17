---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# Module boundaries

| Module | Owns | Does not own |
| --- | --- | --- |
| `contracts` | Public event/profile types and boundary validation | Transport, persistence, lifecycle semantics |
| `signing` | Runtime-compatible HMAC-SHA256 | Credential storage or secret rotation |
| `transport` | HTTP requests, timeout, retries, response/error mapping | Durable queues or business rules |
| `events` | Generic event emission | Event taxonomy or payload transformation |
| `profile` | Typed profile wrapper and profile validation | A second transport implementation |
| `kit` | Public object composition | Browser adapters or framework-specific code |

The only public package entrypoint is `src/index.ts`. Internal modules are not exposed as package subpaths.

The source app owns transaction/outbox durability. Bony Manage owns raw-event storage and downstream projections.

UI impact: no.
