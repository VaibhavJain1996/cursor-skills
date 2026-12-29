import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveSlug } from './slug.mjs';

test('slug fixtures from spec Sec 8.2 / 10.1', () => {
  assert.equal(deriveSlug('Invoice Reconciliation!'), 'invoice-reconciliation');
  assert.equal(deriveSlug('A'.repeat(50)).length <= 40, true);
  assert.equal(deriveSlug('A'.repeat(50)).endsWith('-'), false);
  assert.equal(deriveSlug('!!!'), 'story');
  assert.equal(deriveSlug(''), 'story');
  assert.equal(deriveSlug('請求'), 'story');
});
