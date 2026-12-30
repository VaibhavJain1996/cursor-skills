import { test as base, type Page } from '@playwright/test';
import { E2E_ENV } from '../config/env';
import { ensureOrg } from '../lib/org/ensure';
import { DEFAULT_ORG } from '../lib/org/slug';
import { verifyOrg } from '../lib/org/verify';

export type OrgFixtures = {
  org: string;
  authenticatedPage: Page;
};

export const test = base.extend<OrgFixtures>({
  org: [DEFAULT_ORG, { option: true }],
  authenticatedPage: async ({ browser, org }, use) => {
    const statePath = await ensureOrg(browser, org);
    const context = await browser.newContext({ storageState: statePath, baseURL: E2E_ENV.baseUrl });
    const page = await context.newPage();
    await page.goto('/');
    await verifyOrg(page, org);
    await use(page);
    await context.close();
  },
});

export { expect } from '@playwright/test';
