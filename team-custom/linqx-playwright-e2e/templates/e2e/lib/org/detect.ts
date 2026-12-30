import type { Page } from '@playwright/test';
import { parseCurrentOrg, parseLocalStorageUser, type CurrentOrg } from './parse';
import { ORG_SELECTORS } from './selectors';

export async function getCurrentOrg(page: Page): Promise<CurrentOrg> {
  try {
    const response = await page.request.get(ORG_SELECTORS.currentUserApi);
    if (response.ok()) {
      const parsed = parseCurrentOrg(await response.json(), 'api');
      if (parsed) return parsed;
    }
  } catch {
    // Fall through to localStorage.
  }
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), ORG_SELECTORS.localStorageUserKey);
  const fallback = parseLocalStorageUser(raw);
  if (!fallback) {
    throw new Error('Could not detect current org from /api/auth/auth/user or localStorage user');
  }
  return fallback;
}
