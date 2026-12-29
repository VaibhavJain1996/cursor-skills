---
name: e2e-approval
description: Use when validating, approving, or checking a Playwright E2E plan. Enforces the external approver allowlist, SHA-256 plan binding, and runner HMAC rules.
---

# E2E approval

CLI: `scripts/approval.mjs` with verbs `validate-input`, `validate`, `approve`, `check`.

- Approvers live only in an external file: `E2E_APPROVERS_FILE`, default gitignored `e2e/.approvers.json`. Runner VM: `/etc/e2e-approvers.json`. Placeholders only in committed examples. Identities in tests use `@example.com`.
- Interactive identity: `git config user.email`. Never match display names. Optional `--by` is rejected on mismatch.
- Runner host (`/etc/e2e-runner-host` or `E2E_RUNNER_HOST`): git-email path is off; `approve` needs `--runner-approval`.
- Reject `--runner-*` except `--runner-approval` with exit 2.
- `E2E_RUNNER_SECRET` comes from env only. On a runner host, `check` without the secret fails closed.
- `validate-input` requires the six adapter headings and every story `[UAT-n]`. Optional `## Reviewer Change Requests` is allowed.
- `validate` requires `### Test data`, Brainstorm coverage, `[UAT-n]`, and `e2e/tests/` paths. When `state.json` is present, plan and `**File:**` paths must use that slug.

See `rules/e2e-approval-gate.mdc` and spec Sec 4.2 / 5.1.
