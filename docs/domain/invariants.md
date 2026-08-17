---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# Invariants

1. The exact signed body is the exact body sent over HTTP.
2. A retry never creates a new event identity or changes the payload.
3. Arbitrary event payloads remain JSON without SDK enrichment or normalization.
4. Authentication failures, validation failures, malformed requests, and identity conflicts are never retried.
5. The SDK has no durable queue and cannot guarantee delivery across process restarts.
6. Bridge secrets, signatures, raw payloads, and authorization headers never appear in logs.
7. Profile snapshots use the generic event transport and do not create a second transport path.
8. The package is server-only and has no browser entrypoint.
