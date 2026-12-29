import { test, expect } from '../fixtures/test';

test('seed smoke', { tag: ['@readonly', '@smoke'] }, async ({ authenticatedPage }) => {
  await expect(authenticatedPage).toHaveURL(/.*/);
});
