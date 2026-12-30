# Changelog

## 0.3.0 — Org seed and e2e test users

- Restored org handling after 6b75ced. Default org remains `PlaywrightAutomation`. The seed detects the current org from `GET /api/auth/auth/user`, switches the CarboAdmin super admin through Admin > Users when needed, logs out, and logs in again.
- Optional dedicated org logins: `E2E_USERNAME_<ORG_SLUG>` / `E2E_PASSWORD_<ORG_SLUG>`.
- Plans may create `e2e-auto-` users. Login works only after the super admin edits that user and sets a password. Passwords live in gitignored `.auth/e2e-users.json` mode 0600.
- Numbered story sections (`1.`, numbered headings) parse as acceptance criteria. Work-item reads default to `ADO_FULL_ACCESS_PAT`; git uses `ADO_GIT`.

## 0.2.0 — M0–M4 implementation

- Org selection removed: QA credentials are pre-mapped to PlaywrightAutomation (owner decision Dec 29, 2026). Auth waits for the app and saves storageState; fixtures provide the authenticated page only.

- Removed `commands/` (`e2e-story`, `e2e-generate`, `e2e-heal`). The matching skills are the interactive entry points; the E2E Runner uses stage prompts S1–S4.
- Replaced M0 stub skills and agents with full Guardrails Preamble, `runId` generation, `linqxDependencies` checks, brainstorming contract, adapter, plan validation, review gate, Generator/Healer instructions, test-data rules, and reporting.
- Completed `auth.setup.ts` (B2C, Chrome, 28s B2C timeout, storageState) and an authenticated-page fixture in `fixtures/test.ts`.
- `summary.mjs --zip` writes a real zip with `index.html` at the archive root.
- Added `linqx-playwright-upgrade`, `e2e-offline-sync`, `waitForOfflineSync`, and `@mutating` / per-flow `### Test data` guidance.
- Added the VM-only E2E Runner harness (lock, state, S1–S4, chat commands, 72h expiry, cleanup, ADO fetch, gated push/PR).
- Finalized the nightly Azure pipeline template (`0 23 * * *` UTC, `linqx-e2e-qa-secrets`, `playwright_exploration`, 14-day artifacts, PAT-to-service-principal note).
- Plugin CI: `plugin.json` schema, YAML lint, markdown link check.

## 0.1.0 — M0 scaffold (pre-release)

- Modular Superpowers-style skills, rules, and agent stubs
- Deterministic `approval.mjs`, `healer-guard.mjs`, UAT AST guard, prototype checker, and `summary.mjs` stub
- Mirrored `templates/e2e` and ADO pipeline template
- Placeholder-only `approvers.example.json`
