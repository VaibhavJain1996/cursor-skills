import { chromium } from '@playwright/test';
import { restoreDefaultOrg } from './lib/org/ensure';

export default async function globalTeardown(): Promise<void> {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await restoreDefaultOrg(browser);
  } finally {
    await browser.close();
  }
}
