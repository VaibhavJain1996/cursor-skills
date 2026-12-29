---
name: linqx-playwright-upgrade
description: Use when bumping Playwright in frac-pro-ops e2e/, recopied Test Agent files, or resyncing plugin scripts after a plugin version change.
---

# LINQX Playwright upgrade

Bootstrap / upgrade in `frac-pro-ops` (spec Sec 2, 3.2):

1. In `e2e/`, install or bump `@playwright/test`, `dotenv`, and `typescript@^5.9.0` (stay on TS 5.x).
2. `npx playwright install chrome && npx playwright init-agents --loop=claude`.
3. Diff `playwright-test-{planner,generator,healer}.md` against `../.cursor/agents/` and copy them verbatim. Never hand-edit. If Cursor rejects `model: sonnet`, strip only the `model:` line.
4. `rm -rf e2e/.claude e2e/.mcp.json`.
5. If `e2e/scripts/.plugin-version` differs from this plugin version, recopy `approval.mjs`, `healer-guard.mjs`, `summary.mjs`, and `scripts/lib/`.
6. Verify root `.cursor/mcp.json` launches `playwright-test` with `-c e2e/playwright.config.ts`. On headless Linux wrap with `xvfb-run -a`.
7. Smoke: MCP starts; Planner/Generator/Healer can call `planner_setup_page`, `generator_setup_page`, and `test_run`.
8. Commit in one PR targeting `playwright_exploration` per `e2e-branching`.

Rollback: finish or cancel active runs, then revert the bump PR. Uninstall: disable the plugin, remove `playwright-test` from `.cursor/mcp.json`, delete `e2e/.auth/` and `e2e/.runs/`.
