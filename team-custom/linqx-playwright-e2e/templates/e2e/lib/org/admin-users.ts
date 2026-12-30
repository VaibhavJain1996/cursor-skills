import type { Page } from '@playwright/test';
import { ORG_RIGHTS_MISSING, ORG_SELECTORS } from './selectors';

export async function openAdminUsers(page: Page): Promise<void> {
  for (const route of ORG_SELECTORS.adminUsersRoutes) {
    await page.goto(`/${route}`);
    const search = page.locator(ORG_SELECTORS.searchInput).first();
    if (await search.isVisible().catch(() => false)) return;
  }
  throw new Error('Admin Users page did not load on admin/users or admin/user');
}

export async function searchUsers(page: Page, query: string): Promise<void> {
  const search = page.locator(ORG_SELECTORS.searchInput).first();
  await search.waitFor({ state: 'visible', timeout: 15_000 });
  await search.fill(query);
  await search.press('Enter');
  const icon = page.locator(ORG_SELECTORS.searchIcon).first();
  if (await icon.isVisible().catch(() => false)) await icon.click();
}

export async function openEditUser(page: Page, userName: string): Promise<void> {
  const row = page.locator('tr', { hasText: userName }).first();
  await row.waitFor({ state: 'visible', timeout: 15_000 });
  await row.locator(ORG_SELECTORS.editUserLink).click();
  await page.locator(ORG_SELECTORS.dialog).first().waitFor({ state: 'visible', timeout: 15_000 });
}

export async function assertOwnRecord(page: Page, expectedUserName: string): Promise<void> {
  const dialog = page.locator(ORG_SELECTORS.dialog).first();
  const text = ((await dialog.innerText().catch(() => '')) ?? '').toLowerCase();
  if (!text.includes(expectedUserName.toLowerCase())) {
    throw new Error(`Refusing to edit a user other than ${expectedUserName}`);
  }
}

export async function requireOrganizationDropdown(page: Page): Promise<void> {
  const dropdown = page.locator(ORG_SELECTORS.organizationDisplay).first();
  try {
    await dropdown.waitFor({ state: 'visible', timeout: 8_000 });
  } catch {
    throw new Error(ORG_RIGHTS_MISSING);
  }
}

export async function selectOrganization(page: Page, orgName: string): Promise<void> {
  await requireOrganizationDropdown(page);
  await page.locator(ORG_SELECTORS.organizationDisplay).first().click();
  const option = page.locator(ORG_SELECTORS.organizationOption, {
    has: page.locator(ORG_SELECTORS.organizationOptionName, { hasText: orgName }),
  }).first();
  await option.click({ timeout: 10_000 });
}

export async function saveUser(page: Page): Promise<void> {
  await page.locator(ORG_SELECTORS.saveUser).first().click();
  await page.locator(ORG_SELECTORS.dialog).first().waitFor({ state: 'hidden', timeout: 20_000 }).catch(() => undefined);
}

export async function setPasswordOnEdit(page: Page, password: string): Promise<void> {
  const field = page.locator(ORG_SELECTORS.password).first();
  await field.waitFor({ state: 'visible', timeout: 10_000 });
  await field.fill(password);
}
