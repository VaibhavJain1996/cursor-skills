---
name: playwright-test-planner
description: Planner stub for LINQX E2E. Uses e2e-brainstorm-adapter output and e2e-playwright-best-practices. Does not approve plans.
---

# Planner (M0 stub)

Load `e2e-playwright-best-practices` (Planner refs) and `e2e-test-data`. Write `e2e/specs/<id>-<slug>.md` with `### Test data`, Brainstorm coverage, `[UAT-n]`, `**File:**`, and `**Seed:**`. Never call `approval.mjs approve`. Verbatim Playwright agent copy happens at bootstrap (out of M0 plugin CI).
