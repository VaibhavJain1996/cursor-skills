---
name: e2e-approval
description: Use when validating, approving, or checking a Playwright E2E plan. Enforces the external approver allowlist, SHA-256 plan binding, and runner HMAC rules.
---

# E2E approval

CLI: `scripts/approval.mjs` with verbs `validate-input`, `validate`, `approve`, `check`.

- Approvers live only in an external file: `E2E_APPROVERS_FILE`, default gitignored `e2e/.approvers.json`. Runner VM: `/etc/e2e-approvers.json`.
- Interactive identity: `git config user.email`. Never match display names.
- Runner host (`/etc/e2e-runner-host` or `E2E_RUNNER_HOST`): git-email path is off; `approve` needs `--runner-approval`.
- Reject `--runner-*` except `--runner-approval` with exit 2.
- `E2E_RUNNER_SECRET` comes from env only.

See `rules/e2e-approval-gate.mdc` and spec Sec 4.2 / 5.1.
