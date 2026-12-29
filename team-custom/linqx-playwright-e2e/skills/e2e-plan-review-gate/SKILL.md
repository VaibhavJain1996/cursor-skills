---
name: e2e-plan-review-gate
description: Use when a Planner has written e2e/specs/<id>-<slug>.md and the run must stop for human review before generation.
---

# E2E plan review gate

This is the single human gate. Keep it isolated: interactive approval is `e2e-approval`; runner approval is `scripts/lib/review-gate.mjs`.

1. Run `node e2e/scripts/approval.mjs validate <spec.md>`. The plan needs `### Test data`, a Brainstorm coverage note, `>=1` `[UAT-n]`, and `e2e/tests/` paths. No YAML frontmatter.
2. HARD STOP. Do not generate tests.
3. Interactive: an allowlisted approver runs `approval.mjs approve <spec>`. Then `e2e-generate`.
4. Runner: harness posts the plan, `planSha256`, and `Approved <id>` / `Changes <id>: <notes>` / `Cancel <id>`. Status `awaiting_review`, 72h expiry.

Any plan edit invalidates `<spec>.approval.json` via SHA-256. Spec Sec 4 step 5, Sec 4.2, Sec 8.1.
