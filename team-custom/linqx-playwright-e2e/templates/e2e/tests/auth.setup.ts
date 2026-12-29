import { test as setup, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { E2E_ENV, requireCredentials } from '../config/env';
import { ensurePlaywrightAutomationOrg } from '../fixtures/org';

const B2C_TIMEOUT_MS = 28_000;
const AUTH_BUDGET_MS = 40_000;
const LOCAL_REUSE_MS = 30 * 60 * 1000;

setup.setTimeout(AUTH_BUDGET_MS);

async function looksAuthenticated(page: import('@playwright/test').Page): Promise<boolean> {
  const loginish = page.locator('#email, #signInName, input[type="password"], input[name="password"]');
  if (await loginish.first().isVisible().catch(() => false)) return false;
  const header = page.locator('header, [role="banner"], .navbar, .app-header').first();
  if (await header.isVisible().catch(() => false)) return true;
  return !page.url().includes('/login') && !/b2clogin\.com|login\.microsoftonline\.com/i.test(page.url());
}

async function fillB2cLogin(page: import('@playwright/test').Page, username: string, password: string): Promise<void> {
  const email = page.locator('#email, #signInName, input[type="email"], input[name="loginfmt"]').first();
  await email.waitFor({ state: 'visible', timeout: B2C_TIMEOUT_MS });
  await email.fill(username);
  const passwordField = page.locator('#password, input[type="password"], input[name="passwd"]').first();
  if (!(await passwordField.isVisible().catch(() => false))) {
    const next = page.locator('#next, button[type="submit"], input[type="submit"]').first();
    if (await next.isVisible().catch(() => false)) await next.click();
  }
  await passwordField.waitFor({ state: 'visible', timeout: B2C_TIMEOUT_MS });
  await passwordField.fill(password);
  const submit = page.locator('#next, button[type="submit"], input[type="submit"], button:has-text("Sign in")').first();
  await submit.click();
}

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
          await ensurePlaywrightAutomationOrg(page);
          await context.close();
          return;
        }
      } finally {
        await context.close().catch(() => undefined);
      }
    }
  }

  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto('/', { timeout: B2C_TIMEOUT_MS });
    if (!(await looksAuthenticated(page))) {
      await fillB2cLogin(page, username, password);
      await page.waitForURL((url) => url.origin === new URL(E2E_ENV.baseUrl).origin, { timeout: B2C_TIMEOUT_MS });
    }
    await expect.poll(async () => looksAuthenticated(page), { timeout: B2C_TIMEOUT_MS }).toBeTruthy();
    await ensurePlaywrightAutomationOrg(page);
    await context.storageState({ path: E2E_ENV.authFile });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('PlaywrightAutomation')) throw err;
    throw new Error(`B2C login failed (zero retries): ${message}`);
  } finally {
    await context.close();
  }
});
