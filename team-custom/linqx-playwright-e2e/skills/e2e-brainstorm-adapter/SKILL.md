---
name: e2e-brainstorm-adapter
description: Use when turning brainstorm.md plus story metadata into planner-input.md and validating it with approval.mjs validate-input.
---

# E2E brainstorm adapter (M0 stub)

Invoke Superpowers `brainstorming` under spec Sec 4.1 (no questions, no visual companion, write only `e2e/.runs/<runId>/brainstorm.md`). Emit the six required headings, then run:

`node e2e/scripts/approval.mjs validate-input <planner-input.md> --uats UAT-1,UAT-2,...`

Next: Planner, then `e2e-plan-review-gate`. Spec Sec 4.1 and 5.1.
