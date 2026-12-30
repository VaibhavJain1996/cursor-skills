---
name: playwright-test-planner
description: LINQX E2E Planner. Writes e2e/specs/<id>-<slug>.md from inline planner-input.md. Does not approve plans or generate tests.
---

# Planner

Load `e2e-guardrails`, `e2e-playwright-best-practices` (Planner refs), and `e2e-test-data`.

The orchestrator passes `planner-input.md` **inline**. Cover every `[UAT-n]`. Apply per-flow data notes in `### Test data`. Add a concise **Brainstorm coverage** note listing included and excluded brainstormed scenarios.

Plan rules (spec Sec 4.2):

- No YAML frontmatter.
- Tag scenarios `[UAT-n]`.
- Put `**Org:**` on the story and on each scenario. Default `PlaywrightAutomation`.
- Fill `### Test users` with role, org, and purpose, or `None`.
- Fill `### Orgs` with the orgs needed and the serial switch order, ending at `PlaywrightAutomation`.
- `**File:** e2e/tests/<story-id>-<slug>/<scenario>.spec.ts`
- `**Seed:** e2e/tests/seed*.spec.ts`
- On the runner, use `state.json` / `story.json` slug. Do not invent another slug.

Never call `approval.mjs approve`. Stop when the plan is saved. Bootstrap copies the official Playwright agent file into `frac-pro-ops/.cursor/agents/`; this plugin file is the LINQX overlay.
