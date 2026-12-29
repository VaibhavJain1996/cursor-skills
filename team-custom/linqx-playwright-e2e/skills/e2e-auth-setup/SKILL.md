---
name: e2e-auth-setup
description: Use when configuring Playwright auth reuse, B2C login, or the PlaywrightAutomation org check for LINQX E2E.
---

# E2E auth setup (M0 stub)

`templates/e2e/tests/auth.setup.ts` is a skeleton. `requireCredentials()` runs inside setup so `--list` works without secrets. Local runs may reuse `.auth/user.json` for 30 minutes. Spec Sec 7.
