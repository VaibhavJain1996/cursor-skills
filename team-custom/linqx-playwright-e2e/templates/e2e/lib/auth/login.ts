import { expect, type Page } from '@playwright/test';
import { E2E_ENV } from '../../config/env';

export const B2C_TIMEOUT_MS = 28_000;

export async function looksAuthenticated(page: Page): Promise<boolean> {
  const loginish = page.locator('#email, #signInName, input[type="password"], input[name="password"]');
  if (await loginish.first().isVisible().catch(() => false)) return false;
  const header = page.locator('header, [role="banner"], .navbar, .app-header').first();
  if (await header.isVisible().catch(() => false)) return true;
  return !page.url().includes('/login') && !/b2clogin\.com|login\.microsoftonline\.com/i.test(page.url());
}

export async function fillB2cLogin(page: Page, username: string, password: string): Promise<void> {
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

export async function loginFresh(page: Page, username: string, password: string): Promise<void> {
  await page.goto('/', { timeout: B2C_TIMEOUT_MS });
  if (!(await looksAuthenticated(page))) {
    await fillB2cLogin(page, username, password);
    await page.waitForURL((url) => url.origin === new URL(E2E_ENV.baseUrl).origin, { timeout: B2C_TIMEOUT_MS });
  }
  await expect.poll(async () => looksAuthenticated(page), { timeout: B2C_TIMEOUT_MS }).toBeTruthy();
}

export async function logout(page: Page): Promise<void> {
  await page.goto('/logout', { timeout: B2C_TIMEOUT_MS });
}
