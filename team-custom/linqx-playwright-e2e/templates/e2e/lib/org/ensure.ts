import fs from 'fs';
import type { Browser } from '@playwright/test';
import { authFileForOrg, E2E_ENV } from '../../config/env';
import { loginFresh } from '../auth/login';
import { credentialsForOrg, superAdminCredentials } from './credentials';
import { getCurrentOrg } from './detect';
import { DEFAULT_ORG, storageStateFileName } from './slug';
import { loginAndSaveState, switchOrg } from './switch';
import { verifyOrg } from './verify';

export async function ensureOrg(browser: Browser, orgName = DEFAULT_ORG): Promise<string> {
  const target = orgName.trim() || DEFAULT_ORG;
  const dedicated = credentialsForOrg(target);
  const statePath = authFileForOrg(target);

  if (dedicated.dedicated) {
    if (fs.existsSync(statePath) && !E2E_ENV.isCI) return statePath;
    return loginAndSaveState(browser, { username: dedicated.username, password: dedicated.password, orgName: target });
  }

  const admin = superAdminCredentials();
  const context = await browser.newContext({
    storageState: fs.existsSync(E2E_ENV.authFile) ? E2E_ENV.authFile : undefined,
  });
  const page = await context.newPage();
  try {
    await loginFresh(page, admin.username, admin.password);
    const current = await getCurrentOrg(page);
    if (current.name !== target) {
      await switchOrg(page, target);
    } else {
      await verifyOrg(page, target);
    }
    await context.storageState({ path: statePath });
    return statePath;
  } finally {
    await context.close();
  }
}

export async function restoreDefaultOrg(browser: Browser): Promise<void> {
  await ensureOrg(browser, DEFAULT_ORG);
}

export { storageStateFileName };
