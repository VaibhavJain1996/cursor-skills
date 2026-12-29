import { test as setup } from '@playwright/test';
import fs from 'fs';
import { E2E_ENV, requireCredentials } from '../config/env';

setup('authenticate', async ({ browser }) => {
  requireCredentials();
  // M0 skeleton: B2C login, 30-minute local storageState reuse, and the
  // PlaywrightAutomation org check are specified in Sec 6–7 and land after M0.
  if (!E2E_ENV.isCI && fs.existsSync(E2E_ENV.authFile)) {
    const ageMs = Date.now() - fs.statSync(E2E_ENV.authFile).mtimeMs;
    if (ageMs < 30 * 60 * 1000) {
      const context = await browser.newContext({ storageState: E2E_ENV.authFile });
      await context.close();
      return;
    }
  }
  throw new Error('auth.setup.ts M0 skeleton: implement B2C login before running against QA');
});
