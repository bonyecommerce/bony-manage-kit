---
status: proposed
owner: sdk
last_verified: 2026-08-17
related_issues: []
supersedes: null
---

# Shop profile snapshot contract

`shop.profileSnapshot()` emits the generic event:

```text
eventName: shop.profile.snapshot
eventVersion: 1
```

The payload may contain these fields:

- `primaryDomain`
- `contactEmail`
- `countryCode`
- `currencyCode`
- `timezone`
- `shopifyPlan`
- `shopifyPlus`
- `partnerDevelopment`
- `shopCreatedAt`

The SDK requires at least one field and validates email syntax, uppercase ISO-style country and currency codes, and timezone-bearing ISO timestamps. The raw payload remains untouched after validation. Bony Manage may later project this event into canonical shop profile attributes.
