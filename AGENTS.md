# @bony/manage-kit agent guide

## Project scope

`@bony/manage-kit` is a standalone, server-only TypeScript npm SDK for sending authenticated generic raw events to Bony Manage. It is a client library, not an ingestion service.

The existing `/Users/quocmanhphung/Documents/code/Shopify-App/bony-manage` repository is a read-only contract reference and must never be modified from this project.

## Module ownership

- `src/contracts` owns public event and profile types plus wire-shape validation.
- `src/signing` owns runtime-compatible HMAC signing.
- `src/transport` owns HTTP, timeout, retry, and response mapping behavior.
- `src/events` owns the generic event emission boundary.
- `src/profile` owns the typed profile convenience wrapper.
- `src/kit.ts` owns composition of the public kit.
- `src/index.ts` is the only public package entrypoint.

The owning module introduced by this project is the SDK transport boundary. The public interface introduced is `createBonyKit(config): BonyKit`.

## Public interface rules

- Keep the public API small and namespaced under `events` and `shop`.
- Export public types and typed errors from the root entrypoint only.
- Keep `idempotencyKey` as transport metadata; never add it to the generic event JSON payload.
- Preserve arbitrary event payloads as JSON without normalization, enrichment, or central taxonomy.
- `shop.profileSnapshot()` must delegate to the generic emitter.

## Server-only security rule

The package must not be imported into browser/client-side Shopify app code. Bridge secrets must remain in server environment variables and must never be logged, returned, or bundled into client code.

## Event compatibility rules

- Target `POST /api/v1/ingest/events`.
- Sign lowercase hexadecimal HMAC-SHA256 over `<timestamp>.<exact request body>`.
- Keep the body stable across retries and never generate a replacement event identity.
- Retry only network failures, timeouts, HTTP 429, and HTTP 5xx.
- Do not add lifecycle, cohort, activation, retention, subscription, ledger, Slack, email, database, or outbox behavior to the SDK.

## Commands

```text
pnpm install
pnpm typecheck
pnpm test
pnpm lint
pnpm build
pnpm pack --dry-run
pnpm docs:check
```

## Definition of done

- Public behavior is covered at the `createBonyKit` and injectable `fetch` seams.
- All verification commands pass.
- Documentation describes the server-only boundary, retries, idempotency, errors, and outbox guidance.
- The package exposes no browser entrypoint.
- The reference `bony-manage` repository is unchanged.

## Prohibited changes

- Do not modify the reference repository.
- Do not add a database, durable queue, process-local durable store, or backend-specific SDK dependency.
- Do not add a central event registry or lifecycle classification logic.
- Do not log secrets, signatures, authorization headers, or raw payloads.
- Do not introduce `BaseClient`, `GenericRepository`, or utility-dump modules.

UI impact: no.
