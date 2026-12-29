import { test, expect } from '../fixtures/test';

test('seed smoke', { tag: ['@readonly', '@smoke'] }, async ({ orgReadyPage }) => {
  await expect(orgReadyPage).toHaveURL(/.*/);
});
