---
name: e2e-branching
description: Use when cutting, pushing, or opening a PR for frac-pro-ops e2e/ work. Delegates to linqx-branching-strategy; does not restate its rules.
---

# E2E branching reference

Load the **linqx-branching-strategy** skill (>= 1.4.0) and follow its Playwright E2E section. This plugin does not own branching.

Interactive: cut `<id>-<slug>-e2e` from `playwright_exploration`; push and PR only after explicit approval.

Runner: the harness creates the story branch. Push and PR into `playwright_exploration` happen only after allowlisted `Push <id>` (`scripts/lib/push-gate.mjs`). Never force-push. Never target `unified_*` or `release_*`.

See `rules/e2e-branching-reference.mdc`. Spec Sec 3.3.
