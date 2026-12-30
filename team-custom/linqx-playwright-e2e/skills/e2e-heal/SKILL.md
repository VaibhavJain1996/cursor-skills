---
name: e2e-heal
description: Use when a generated Playwright spec failed and a Healer attempt is about to run. The harness, not the Healer, calls healer-guard.mjs.
---

# E2E heal

1. `node e2e/scripts/healer-guard.mjs before <runId> <spec.ts>`
2. Inject `e2e-guardrails`. One Healer attempt (`agents/playwright-test-healer.md`)
3. `node e2e/scripts/healer-guard.mjs after <runId> <spec.ts>`

Max 3 attempts per spec (exit 10). UAT matcher/expected edits roll back (exit 11). Locator fixes are allowed, including Admin Users and org dropdown selectors in `lib/org/selectors.ts` after live confirmation. After the cap, mark app bugs with the spec `test.fixme()` format. Hardcoded record/well/stage literals in `@mutating` specs are a non-blocking warning.

See `e2e-uat-guard` and spec Sec 5.1–5.2.
