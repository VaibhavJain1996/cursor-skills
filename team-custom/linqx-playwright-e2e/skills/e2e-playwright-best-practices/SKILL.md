---
name: e2e-playwright-best-practices
description: Use when a Planner, Generator, or Healer needs the merged playwright-best-practices v1.2 guidance for LINQX E2E work.
---

# Merged playwright-best-practices

Resolve `playwright-best-practices` v1.2 by glob under the Cursor plugin cache (no hardcoded SHA). Do not copy its content here. `linqx-ops-offline-sync` is not merged.

- Planner: `core/test-data`, `core/test-tags`, `core/annotations`
- Generator: `core/locators`, `core/assertions-waiting`, `core/fixtures-hooks`, `advanced/authentication`, `frameworks/angular`
- Healer: `debugging/flaky-tests`

LINQX rules win on conflict. Spec Sec 5.3.
