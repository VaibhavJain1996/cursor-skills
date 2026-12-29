---
name: playwright-test-healer
description: Healer stub for LINQX E2E. Uses e2e-heal, e2e-uat-guard, and e2e-playwright-best-practices. Never calls healer-guard.mjs.
---

# Healer (M0 stub)

Load `e2e-heal`, `e2e-uat-guard`, and `e2e-playwright-best-practices` (Healer refs). One attempt per invocation. Locator fixes only for `[UAT-n]` assertions. Never call `healer-guard.mjs` or `approval.mjs approve`.
