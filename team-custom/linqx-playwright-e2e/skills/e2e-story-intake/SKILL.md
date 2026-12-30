---
name: e2e-story-intake
description: Use when pulling a completed frac-pro-ops user story into an E2E run, including UAT-1..N and optional docs/designs/<id>/approved.md.
---

# E2E story intake

Collect story id, title, verbatim acceptance criteria, and the target org. Include `docs/designs/<id>/approved.md` when present.

- Parse `[UAT-n]` tags when they are the full set. When the story numbers its sections (`1.`, numbered headings), parse those numbered criteria even if a couple of `UAT-n` strings also appear.
- Target org defaults to `PlaywrightAutomation`. Read `Organization:` / `Org:` from the story. If two orgs are named, keep both and plan a serial switch.
- Interactive: use the developer's own ADO access. Work-item reads default to `ADO_FULL_ACCESS_PAT`. `ADO_READONLY_PAT` is an optional override. Do not put PATs on the command line. Git operations use `ADO_GIT`.
- Runner: read `e2e/.runs/<runId>/story.json` only. Never call ADO from an agent. The harness fetched the story and stored `slug`, `orgName`, `orgs`, plus canonical paths.

Compute nothing that the runner already stored: copy `slug` and paths from `story.json`.

Next: `e2e-branching`, then `e2e-brainstorm-adapter`. Spec Sec 4 step 1 and Sec 8.1 `context`.
