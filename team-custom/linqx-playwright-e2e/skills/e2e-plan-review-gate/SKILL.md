---
name: e2e-plan-review-gate
description: Use when a Planner has written e2e/specs/<id>-<slug>.md and the run must stop for human review before generation.
---

# E2E plan review gate (M0 stub)

Validate with `approval.mjs validate <spec>`. HARD STOP. Do not generate tests until `e2e-approval` reports `check` exit 0.

Spec Sec 4 step 5 and Sec 5.1.
