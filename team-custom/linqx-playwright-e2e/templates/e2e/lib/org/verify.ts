import type { Page } from '@playwright/test';
import { getCurrentOrg } from './detect';
import { retryUntil, verifyOrgMatch } from './retry';

export async function verifyOrg(page: Page, expectedOrg: string): Promise<void> {
  await retryUntil(async () => {
    const current = await getCurrentOrg(page);
    if (!verifyOrgMatch(current.name, expectedOrg)) {
      throw new Error(`Expected org ${expectedOrg}, found ${current.name}`);
    }
    return current;
  });
}
