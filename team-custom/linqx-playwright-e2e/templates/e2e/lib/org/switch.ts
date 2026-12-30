import type { Browser, Page } from '@playwright/test';
import { E2E_ENV, authFileForOrg } from '../../config/env';
import { loginFresh, logout } from '../auth/login';
import { appendOrgChange } from '../users/ledger';
import { superAdminCredentials } from './credentials';
import { getCurrentOrg } from './detect';
import {
  assertOwnRecord,
  openAdminUsers,
  openEditUser,
  saveUser,
  searchUsers,
  selectOrganization,
} from './admin-users';
import { verifyOrg } from './verify';

export async function switchOrg(page: Page, targetOrg: string): Promise<void> {
  const creds = superAdminCredentials();
  const current = await getCurrentOrg(page);
  if (current.name === targetOrg) return;

  await openAdminUsers(page);
  await searchUsers(page, creds.username);
  await openEditUser(page, creds.username);
  await assertOwnRecord(page, creds.username);
  await selectOrganization(page, targetOrg);
  await saveUser(page);
  appendOrgChange({
    from: current.name,
    to: targetOrg,
    at: new Date().toISOString(),
    reason: 'super-admin-org-switch',
  });

  await logout(page);
  await loginFresh(page, creds.username, creds.password);
  await verifyOrg(page, targetOrg);
}

export async function loginAndSaveState(
  browser: Browser,
  opts: { username: string; password: string; orgName: string },
): Promise<string> {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await loginFresh(page, opts.username, opts.password);
    await verifyOrg(page, opts.orgName);
    const filePath = authFileForOrg(opts.orgName);
    await context.storageState({ path: filePath });
    return filePath;
  } finally {
    await context.close();
  }
}

export { E2E_ENV };
