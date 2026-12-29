---
name: e2e-test-data
description: Use when deciding how a Playwright E2E scenario obtains records. Per-flow choice lives in the plan's ### Test data section.
---

# E2E test data

- QA credentials are pre-mapped to `PlaywrightAutomation`. Snapshot create/restore is DevOps-owned. This plugin has no reload logic and does not pick or switch orgs.
- How each story obtains records is a **per-flow** decision in the plan's `### Test data` (for example in-progress Field Tickets via the `+` icon; completed tickets case by case; read-only when nothing is written).
- `claimCleanRecord` in `fixtures/test.ts` is optional, not the default.
- `@mutating` specs run against the pre-mapped QA org. After writes that go through the service worker, call `waitForOfflineSync` from `fixtures/offline-sync.ts`.
- Healer edits that introduce hardcoded record/well/stage literals in `@mutating` specs get a non-blocking warning.

Spec Sec 6.
