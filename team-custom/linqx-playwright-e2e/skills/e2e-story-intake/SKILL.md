---
name: e2e-story-intake
description: Use when pulling a completed frac-pro-ops user story into an E2E run, including UAT-1..N and optional docs/designs/<id>/approved.md.
---

# E2E story intake

Collect story id, title, and verbatim `[UAT-n]` acceptance criteria. Include `docs/designs/<id>/approved.md` when present.

- Interactive: use the developer's own ADO access. Do not put PATs on the command line.
- Runner: read `e2e/.runs/<runId>/story.json` only. Never call ADO from an agent. The harness fetched the story with `ADO_READONLY_PAT` and stored `slug` plus canonical paths.

Compute nothing that the runner already stored: copy `slug` and paths from `story.json`.

Next: `e2e-branching`, then `e2e-brainstorm-adapter`. Spec Sec 4 step 1 and Sec 8.1 `context`.
