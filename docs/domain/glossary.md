---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# Glossary

- **Raw event**: an immutable app-defined source fact sent to Bony Manage.
- **Event identity**: the caller-provided `eventId`, optional `X-Idempotency-Key`, or both.
- **Duplicate**: an exact reuse of an existing event identity and immutable data.
- **Conflict**: reuse of an identity with different immutable data; it must not overwrite the original event.
- **Profile snapshot**: the typed `shop.profile.snapshot` generic event convenience helper.
- **Source outbox**: an application-owned durable record used before SDK delivery when loss is unacceptable.
