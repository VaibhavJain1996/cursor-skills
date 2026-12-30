import type { Page } from '@playwright/test';
import { ORG_SELECTORS } from '../org/selectors';
import {
  openAdminUsers,
  openEditUser,
  saveUser,
  searchUsers,
  selectOrganization,
  setPasswordOnEdit,
} from '../org/admin-users';
import { appendUserLedger } from './ledger';
import { generateStrongPassword } from './password';
import { e2eUserEmail, isE2ePrefixedUser } from './prefix';
import { readPasswordStore, saveUserPassword } from './store';

export type TestUserRequest = {
  slug: string;
  role: string;
  org: string;
  purpose: string;
};

async function fillCreateForm(page: Page, email: string, org: string, role: string): Promise<void> {
  await page.locator(ORG_SELECTORS.createUserButton).first().click();
  await page.locator(ORG_SELECTORS.dialog).first().waitFor({ state: 'visible', timeout: 15_000 });
  await page.locator(ORG_SELECTORS.firstName).fill('E2E');
  await page.locator(ORG_SELECTORS.lastName).fill('Auto');
  await page.locator(ORG_SELECTORS.title).fill('E2E Auto');
  await page.locator(ORG_SELECTORS.userName).first().fill(email);
  await selectOrganization(page, org);
  const roleBox = page.getByRole('checkbox', { name: new RegExp(requestRoleSafe(role), 'i') }).first();
  if (await roleBox.isVisible().catch(() => false)) await roleBox.check();
  await saveUser(page);
}

function requestRoleSafe(value: string): string {
  return String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function ensureE2eUser(page: Page, request: TestUserRequest): Promise<{ userName: string; reused: boolean }> {
  const userName = e2eUserEmail(request);
  if (!isE2ePrefixedUser(userName)) {
    throw new Error('Refusing to create a user without the e2e-auto- prefix');
  }

  await openAdminUsers(page);
  await searchUsers(page, userName);
  const existing = page.locator('tr', { hasText: userName }).first();
  const reused = await existing.isVisible().catch(() => false);
  if (!reused) {
    await fillCreateForm(page, userName, request.org, request.role);
    await searchUsers(page, userName);
  }

  const stored = readPasswordStore();
  const password = stored[userName] ?? generateStrongPassword();
  await openEditUser(page, userName);
  const dialogText = ((await page.locator(ORG_SELECTORS.dialog).first().innerText().catch(() => '')) ?? '').toLowerCase();
  if (!dialogText.includes(userName.toLowerCase()) || !isE2ePrefixedUser(userName)) {
    throw new Error('Refusing to edit a user that is not an e2e-auto- record');
  }
  await setPasswordOnEdit(page, password);
  await saveUser(page);
  saveUserPassword(userName, password);

  appendUserLedger({
    userName,
    role: request.role,
    org: request.org,
    purpose: request.purpose,
    reused,
    createdAt: new Date().toISOString(),
  });

  return { userName, reused };
}
