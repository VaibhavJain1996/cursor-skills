---
name: e2e-auth-setup
description: Use when configuring Playwright auth reuse, B2C login, org seed, or test-user password setup for LINQX E2E.
---

# E2E auth setup

`templates/e2e/tests/auth.setup.ts`:

- `requireCredentials()` runs inside setup so `--list` works without secrets.
- Real Chrome (`channel: 'chrome'`). B2C waits use a 28s timeout. Setup budget is 120s because an org restore may need Admin Users plus a fresh login.
- Local (`!CI`): reuse `.auth/user.json` when it is `< 30 min` old, the session still looks authenticated, and `/api/auth/auth/user` reports `PlaywrightAutomation`.
- CI always logs in fresh. Zero retries on B2C failure (lockout risk).
- The default QA login (`E2E_USERNAME` / `E2E_PASSWORD`) is a CarboAdmin super admin.
- After login, detect the current org from `GET /api/auth/auth/user` (localStorage `user` fallback). If it is not `PlaywrightAutomation`, switch through Admin > Users, log out, log in again, and retry verification for up to 90s.
- Save `storageState` to `.auth/user.json`. Other orgs use `.auth/org-<SLUG>.json`. Both paths are gitignored.

Org seed lives in `lib/org/` and `fixtures/org.ts`. Tests set `test.use({ org: 'ProFrac' })` or rely on the `PlaywrightAutomation` default. Prefer `E2E_USERNAME_<ORG_SLUG>` / `E2E_PASSWORD_<ORG_SLUG>` when those env vars exist.

Created test users: Admin > Users create, then edit that same `e2e-auto-` user and set a password. The password field is `input[formControlName="password"]` and is visible only on edit. Selectors need Planner and Healer confirmation. Passwords stay in `.auth/e2e-users.json` mode 0600.

Spec Sec 6–7. Owner design Dec 30, 2026.
