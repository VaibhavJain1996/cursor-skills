---
name: e2e-auth-setup
description: Use when configuring Playwright auth reuse or B2C login for LINQX E2E.
---

# E2E auth setup

`templates/e2e/tests/auth.setup.ts`:

- `requireCredentials()` runs inside setup so `--list` works without secrets.
- Real Chrome (`channel: 'chrome'`). B2C waits use a 28s timeout; setup budget is 40s.
- Local (`!CI`): reuse `.auth/user.json` when it is `< 30 min` old and an isolated context still looks authenticated.
- CI always logs in fresh. Zero retries on B2C failure (lockout risk).
- After B2C login the QA user lands in the app. QA credentials are pre-mapped to `PlaywrightAutomation`; do not pick or switch orgs.
- Wait for the app to load, then save `storageState` to `.auth/user.json`.

Spec Sec 6–7. Owner decision Dec 29, 2026: no org selection.
