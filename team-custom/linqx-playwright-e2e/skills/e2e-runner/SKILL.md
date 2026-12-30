---
name: e2e-runner
description: Use when operating the VM-only E2E Runner harness that drives one story at a time through Cursor CLI stage prompts S1–S4.
---

# E2E Runner harness

VM-only. One story at a time. Entry: `node scripts/runner.mjs`. Spec Sec 8.

- Chat commands: `Run <id>`, `Approved <id>`, `Changes <id>: <notes>`, `Cancel <id>`, `Push <id>`, `Resume <id>`, `Unlock <id>`.
- Human gates stay isolated: `scripts/lib/review-gate.mjs` and `scripts/lib/push-gate.mjs`.
- Secrets (`ADO_FULL_ACCESS_PAT`, optional `ADO_READONLY_PAT` override, `ADO_GIT`, `E2E_RUNNER_SECRET`) live in harness env only and are stripped from Cursor CLI and Playwright children. Git operations use `ADO_GIT`.
- Cursor CLI: `xvfb-run -a <cursor-cli> -p "<stage prompt + preamble>"`.
- Setup requires `/etc/e2e-runner-host`, `/etc/e2e-approvers.json`, and a non-approver git email.
- Push and PR into `playwright_exploration` happen only after allowlisted `Push <id>`.

See `e2e-story`, `e2e-plan-review-gate`, and spec Sec 8.1–8.4.
