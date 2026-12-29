---
name: e2e-auth-setup
description: Use when configuring Playwright auth reuse, B2C login, or the PlaywrightAutomation org check for LINQX E2E.
---

# E2E auth setup

`templates/e2e/tests/auth.setup.ts`:

- `requireCredentials()` runs inside setup so `--list` works without secrets.
- Real Chrome (`channel: 'chrome'`). B2C waits use a 28s timeout; setup budget is 40s.
- Local (`!CI`): reuse `.auth/user.json` when it is `< 30 min` old and an isolated context still looks authenticated.
- CI always logs in fresh. Zero retries on B2C failure (lockout risk).
- After login, select/verify `PlaywrightAutomation`. Missing org fails fast: `Snapshot org PlaywrightAutomation not loaded in QA`.
- Save `storageState` to `.auth/user.json`. `storageState` omits IndexedDB, so `fixtures/test.ts` re-selects the org in every context.

Spec Sec 6–7.
