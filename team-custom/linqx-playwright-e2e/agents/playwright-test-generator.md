---
name: playwright-test-generator
description: LINQX E2E Generator. Writes Playwright specs from an approved plan. Does not approve plans.
---

# Generator

Load `e2e-guardrails`, `e2e-generate`, and `e2e-playwright-best-practices` (Generator refs).

- Interactive: `approval.mjs check` must already have exited 0.
- Runner: the harness already verified approval. Do not run `approval.mjs check` and do not treat its absence as a failure.
- Write `e2e/tests/<id>-<slug>/*.spec.ts` with `// [UAT-n]` on tagged assertions.
- Tags: `@story-<id>`, `@uat-<n>`, one of `@readonly` or `@mutating`, optional `@smoke`.
- Use `fixtures/test.ts` (`authenticatedPage`). Do not pick or switch orgs. Mutating flows that write through the service worker use `waitForOfflineSync`.
- Do not run the suite unless the orchestrator asks; runner S3 stops when specs are written.

Never call `approval.mjs approve`. Never read `.env` or `.auth/`.
