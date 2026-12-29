import type { Page } from '@playwright/test';
import { E2E_ENV } from '../config/env';

export const SNAPSHOT_ORG_MISSING = 'Snapshot org PlaywrightAutomation not loaded in QA';

async function orgVisible(page: Page, timeoutMs: number): Promise<boolean> {
  const org = E2E_ENV.orgName;
  const locator = page.getByText(org, { exact: true }).first();
  try {
    await locator.waitFor({ state: 'visible', timeout: timeoutMs });
    return true;
  } catch {
    return false;
  }
}

async function trySelectOrg(page: Page): Promise<void> {
  const org = E2E_ENV.orgName;
  const switcher = page
    .getByRole('button', { name: /org|organization|organisation|tenant|company/i })
    .or(page.locator('[data-testid="org-switcher"], [aria-label*="org" i], select[name*="org" i]'))
    .first();
  if (!(await switcher.isVisible().catch(() => false))) return;
  const tag = await switcher.evaluate((el) => el.tagName.toLowerCase()).catch(() => '');
  if (tag === 'select') {
    await switcher.selectOption({ label: org }).catch(async () => {
      await switcher.selectOption({ value: org });
    });
    return;
  }
  await switcher.click();
  const option = page.getByRole('option', { name: org }).or(page.getByText(org, { exact: true })).first();
  await option.click({ timeout: 10_000 });
}

/** Verify or select the constant snapshot org. Fail fast; never retry into a half-loaded org. */
export async function ensurePlaywrightAutomationOrg(page: Page, { timeoutMs = 15_000 } = {}): Promise<void> {
  if (await orgVisible(page, 5_000)) return;
  try {
    await trySelectOrg(page);
  } catch {
    throw new Error(SNAPSHOT_ORG_MISSING);
  }
  if (!(await orgVisible(page, timeoutMs))) {
    throw new Error(SNAPSHOT_ORG_MISSING);
  }
}
