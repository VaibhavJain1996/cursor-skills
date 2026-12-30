import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePlan } from './validate-plan.mjs';
import { VALID_PLAN } from './test-helpers.mjs';

test('validate accepts a well-formed plan', () => {
  assert.equal(validatePlan(VALID_PLAN, { slug: 'invoice-reconciliation' }).ok, true);
});

test('validate rejects File paths outside e2e/tests', () => {
  const bad = VALID_PLAN.replace('e2e/tests/149971-invoice-reconciliation/heading.spec.ts', 'src/heading.spec.ts');
  assert.equal(validatePlan(bad).ok, false);
});

test('validate requires a story org, scenario org, org list, and test users section', () => {
  const missing = VALID_PLAN.replaceAll('**Org:** PlaywrightAutomation\n', '');
  const result = validatePlan(missing);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((error) => /Org/.test(error)));
});
