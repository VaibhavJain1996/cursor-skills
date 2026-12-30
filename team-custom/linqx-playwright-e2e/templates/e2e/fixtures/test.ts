import { expect, type Locator } from '@playwright/test';
import { E2E_ENV } from '../config/env';
import { test as orgTest } from './org';

export { test } from './org';
export type { OrgFixtures } from './org';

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

export { expect };
export { orgTest };
