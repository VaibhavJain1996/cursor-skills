---
name: e2e-test-data
description: Use when deciding how a Playwright E2E scenario obtains records. Per-flow choice lives in the plan's ### Test data section.
---

# E2E test data

- Default org is `PlaywrightAutomation`. A story may name another org. The org seed detects the current org and switches when needed. Snapshot create/restore stays DevOps-owned.
- How each story obtains records is a **per-flow** decision in the plan's `### Test data`.
- `### Test users` lists role, org, and purpose when a story needs a created user. Reuse an existing `e2e-auto-` user before creating a new one.
- Created users get a working login only after the super admin edits that user and sets a password. Do not assume a newly created user can sign in before that edit.
- `claimCleanRecord` in `fixtures/test.ts` is optional, not the default.
- `@mutating` specs run in the scenario org. After writes that go through the service worker, call `waitForOfflineSync` from `fixtures/offline-sync.ts`.
- Healer edits that introduce hardcoded record/well/stage literals in `@mutating` specs get a non-blocking warning.

Spec Sec 6.
