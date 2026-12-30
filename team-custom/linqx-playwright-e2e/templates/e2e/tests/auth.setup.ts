import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { E2E_ENV, requireCredentials } from '../config/env';
import { B2C_TIMEOUT_MS, loginFresh, looksAuthenticated } from '../lib/auth/login';
import { getCurrentOrg } from '../lib/org/detect';
import { DEFAULT_ORG } from '../lib/org/slug';
import { switchOrg } from '../lib/org/switch';
import { verifyOrg } from '../lib/org/verify';

const AUTH_BUDGET_MS = 120_000;
const LOCAL_REUSE_MS = 30 * 60 * 1000;

setup.setTimeout(AUTH_BUDGET_MS);

setup('authenticate', async ({ browser }) => {
  const { username, password } = requireCredentials();
  fs.mkdirSync(path.dirname(E2E_ENV.authFile), { recursive: true });

  if (!E2E_ENV.isCI && fs.existsSync(E2E_ENV.authFile)) {
    const ageMs = Date.now() - fs.statSync(E2E_ENV.authFile).mtimeMs;
    if (ageMs < LOCAL_REUSE_MS) {
      const context = await browser.newContext({ storageState: E2E_ENV.authFile });
      const page = await context.newPage();
      try {
        await page.goto('/', { timeout: B2C_TIMEOUT_MS });
        if (await looksAuthenticated(page)) {
          const current = await getCurrentOrg(page);
          if (current.name === DEFAULT_ORG) {
            await context.close();
            return;
          }
        }
      } finally {
        await context.close().catch(() => undefined);
      }
    }
  }

  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await loginFresh(page, username, password);
    const current = await getCurrentOrg(page);
    if (current.name !== DEFAULT_ORG) {
      await switchOrg(page, DEFAULT_ORG);
    }
    await verifyOrg(page, DEFAULT_ORG);
    await context.storageState({ path: E2E_ENV.authFile });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`B2C login failed (zero retries): ${message}`);
  } finally {
    await context.close();
  }
});

export { expect };
