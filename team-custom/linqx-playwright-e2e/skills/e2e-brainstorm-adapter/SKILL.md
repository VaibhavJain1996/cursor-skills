---
name: e2e-brainstorm-adapter
description: Use when invoking Superpowers brainstorming for a LINQX E2E story and adapting brainstorm.md into planner-input.md.
---

# Brainstorming contract and structured adapter

## Non-interactive override (spec Sec 4.1)

The ADO story, `UAT-1..N`, and optional design doc are the complete brief.

1. Ask **zero** clarifying questions. List open points as assumptions.
2. Do **not** offer the visual companion. Skip brainstorming's design-approval HARD-GATE and spec-review gate. The plan review gate is the single human gate.
3. Do **not** write `docs/superpowers/` and do **not** `git commit`. Write only gitignored `e2e/.runs/<runId>/brainstorm.md`.
4. Do **not** invoke `writing-plans`. Return to `e2e-story` (interactive) or finish S1 (runner).

## Adapter

Read `brainstorm.md` plus story metadata and emit `e2e/.runs/<runId>/planner-input.md` with six required headings:

1. `# Story Context` — ADO ID, title, `E2E_BASE_URL`, target org (default `PlaywrightAutomation`), orgs needed, switch order, design doc link
2. `## Acceptance Criteria` — numbered `[UAT-1]`..`[UAT-n]` verbatim
3. `## Brainstormed Scenarios & Edge Cases`
4. `## Additional Suggested Scenarios (no UAT mapping)`
5. `## Per-Flow Test Data Notes`
6. `## Required Output Paths` — seed, plan, `**File:**` paths. On the runner, copy slug and paths from `story.json`.

CLI: `node scripts/adapter.mjs --story <story.json> --brainstorm <brainstorm.md> --out <planner-input.md>` then `node e2e/scripts/approval.mjs validate-input <planner-input.md> --uats UAT-1,UAT-2,...`. One retry from `brainstorm.md`. Optional heading `## Reviewer Change Requests` is allowed.

Pass **planner-input.md contents inline** to the Planner. Spec Sec 4.1 and 5.1.
