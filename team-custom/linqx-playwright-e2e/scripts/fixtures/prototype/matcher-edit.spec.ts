import { test, expect } from '@playwright/test';

test('invoice heading', { tag: ['@story-1', '@uat-1', '@readonly'] }, async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Invoices' })).toHaveText('Draft'); // [UAT-1]
});
