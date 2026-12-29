import { test as base, expect, type Page, type Locator } from '@playwright/test';
import { E2E_ENV } from '../config/env';

// Optional per-flow helper when a scenario chooses to pick an unused row from a list
export async function claimCleanRecord(
  opts: { list: Locator; isClean: (row: Locator) => Promise<boolean>; timeoutMs?: number },
): Promise<Locator> {
  try {
    await opts.list.first().waitFor({ state: 'visible', timeout: opts.timeoutMs ?? 15_000 });
  } catch {
    throw new Error(`No clean record visible in ${E2E_ENV.orgName} (list never hydrated)`);
  }
  const count = await opts.list.count();
  for (let i = 0; i < count; i++) {
    const row = opts.list.nth(i);
    if (await opts.isClean(row)) return row;
  }
  throw new Error(`No clean record matching predicate in ${E2E_ENV.orgName}`);
}

export const test = base.extend<{ authenticatedPage: Page }>({
  authenticatedPage: async ({ context, page }, use) => {
    const baseOrigin = new URL(E2E_ENV.baseUrl).origin;
    await context.addInitScript(
      ({ origin }) => {
        if (window.location.origin === origin) {
          // MSAL sessionStorage restore is origin-guarded; storageState omits IndexedDB.
        }
      },
      { origin: baseOrigin },
    );
    await page.goto('/');
    await use(page);
  },
});
export { expect };
