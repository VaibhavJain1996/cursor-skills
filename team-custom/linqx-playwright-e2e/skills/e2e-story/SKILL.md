---
name: e2e-story
description: Use when starting or resuming a LINQX Playwright E2E story. Sequences intake, non-interactive brainstorming, the adapter, Planner, and the review gate. Stops before generation.
---

# E2E story orchestrator

Thin sequencer. Load each step's skill by name. Do not inline their content.

## Startup

1. Run `node <plugin>/scripts/deps-check.mjs`. Abort if Superpowers `brainstorming` is missing (`Required skill superpowers/brainstorming not found; install the superpowers plugin.`). Warn if `linqx-branching-strategy` is below `>=1.4.0`.
2. Interactive mode only: generate `runId` as `<story-id>-<YYYYMMDD-HHmmss>` (`scripts/lib/run-id.mjs`, UTC). On the E2E Runner the harness creates `runId` and this skill is not the entry point; stages use S1–S4.
3. Inject `e2e-guardrails` into every subagent prompt.

## Sequence (interactive)

1. `e2e-story-intake` — story id, title, verbatim `[UAT-n]`, optional `docs/designs/<id>/approved.md`.
2. `e2e-branching` — follow `linqx-branching-strategy` E2E section (`playwright_exploration`, `<id>-<slug>-e2e`).
3. Invoke Superpowers `brainstorming` under the Sec 4.1 contract in `e2e-brainstorm-adapter`.
4. Adapter writes `e2e/.runs/<runId>/planner-input.md`. Run `approval.mjs validate-input`.
5. Invoke Planner (`agents/playwright-test-planner.md`) with `planner-input.md` **inline**. Plan path `e2e/specs/<id>-<slug>.md`.
6. `e2e-plan-review-gate` — HARD STOP.

Generation is `e2e-generate`. Healing is `e2e-heal`. Approval is `e2e-approval`. Spec: `docs/spec-v14.md` Sec 4.
