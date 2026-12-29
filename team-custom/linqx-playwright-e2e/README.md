# linqx-playwright-e2e (M0 pre-release)

Modular Cursor plugin scaffold for LINQX Playwright E2E on `frac-pro-ops`. Approved spec: [`docs/spec-v14.md`](docs/spec-v14.md).

## What M0 covers

- Thin CLIs: `scripts/approval.mjs`, `healer-guard.mjs`, `uat-guard.mjs`, `check-prototype.mjs`, `summary.mjs`
- Single-purpose modules under `scripts/lib/`
- Small skills, rules, and Planner/Generator/Healer agent stubs
- Mirrored `templates/e2e` and `templates/azure-pipelines/e2e-playwright.yml`
- Plugin CI: `npm test` and `tsc --noEmit` for the templates

Out of scope: E2E Runner harness, live QA smoke against `PlaywrightAutomation`, and any `frac-pro-ops` / ADO change.

## Tests

```bash
cd team-custom/linqx-playwright-e2e
npm install
npm test
npm run check:prototype
```

Node >= 22. Tests use synthetic identities such as `approver@example.com`.

## Approvers file

The plugin never hardcodes approver IDs or emails.

1. Copy `templates/e2e/approvers.example.json` to a gitignored `e2e/.approvers.json` (or set `E2E_APPROVERS_FILE`).
2. Replace placeholders with real IDs and emails only in that uncommitted file.
3. On the runner VM the allowlist is `/etc/e2e-approvers.json`.

Committed example entries use names only (`Rishabh Suri`, `Rupesh`, `Pulkit Singhal`) and placeholder IDs/emails.
