---
name: e2e-offline-sync
description: Use when a LINQX E2E flow writes through the fracproop-ui service worker and must wait for offline sync before asserting persistence.
---

# Offline sync wait

The app uses the `sw-sync.js` service worker. After a mutating UI write, call `waitForOfflineSync` from `templates/e2e/fixtures/offline-sync.ts`.

- Waits until the IndexedDB outbox is drained and/or `/v1/sync/*` returns 2xx.
- On timeout, attaches `offline-sync-stall.json` (sync hits + outbox dump) and fails the test.
- Do not use `waitForTimeout`.

`linqx-ops-offline-sync` is not merged into agent behaviour; this fixture is the E2E wait only. Spec Sec 3.3, 4.4, 6.
