import test from 'node:test';
import assert from 'node:assert/strict';
import { sidecarPathForSpec, storyIdFromSpecPath, slugFromSpecPath } from './paths.mjs';

test('sidecar path replaces .md with .approval.json', () => {
  assert.equal(sidecarPathForSpec('e2e/specs/149971-invoice.md'), 'e2e/specs/149971-invoice.approval.json');
});

test('story id and slug come from the plan filename', () => {
  assert.equal(storyIdFromSpecPath('e2e/specs/149971-invoice-reconciliation.md'), '149971');
  assert.equal(slugFromSpecPath('e2e/specs/149971-invoice-reconciliation.md'), 'invoice-reconciliation');
});
