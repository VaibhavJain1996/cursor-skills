---
name: e2e-generate
description: Use when an approved E2E plan should be turned into Playwright specs, verified, and healed if needed.
---

# E2E generate

1. Interactive: `node e2e/scripts/approval.mjs check <spec.md>` must exit 0. Runner: the harness already ran `check` with `E2E_RUNNER_SECRET`; the Generator must not run `check`.
2. Inject `e2e-guardrails`. Invoke `agents/playwright-test-generator.md`.
3. Write `e2e/tests/<id>-<slug>/*.spec.ts`. Tag assertions `// [UAT-n]`. Tags: `@story-<id>`, `@uat-<n>`, one of `@readonly` or `@mutating`, optional `@smoke`.
4. Set `test.use({ org })` from the plan scenario org. Default `PlaywrightAutomation`. Use `ensureE2eUser` only for `e2e-auto-` users listed in `### Test users`.
5. Headed verify. On failure, `e2e-heal` (max 3 per spec). Then headless check.
6. `e2e-reporting` (`summary.mjs`, `--zip` on the runner).

UAT stays `@readonly` in v1. Spec Sec 4 steps 6–7 and Sec 5.3.
