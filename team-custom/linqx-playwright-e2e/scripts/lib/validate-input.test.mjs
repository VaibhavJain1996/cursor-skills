import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePlannerInput } from './validate-input.mjs';
import { VALID_PLANNER_INPUT } from './test-helpers.mjs';

test('validate-input accepts the six headings and optional reviewer requests', () => {
  const withReview = `${VALID_PLANNER_INPUT}\n## Reviewer Change Requests\nPlease add a negative case.\n`;
  const result = validatePlannerInput(withReview, ['UAT-1', 'UAT-2']);
  assert.equal(result.ok, true);
});

test('validate-input fails when a story UAT is missing', () => {
  const result = validatePlannerInput(VALID_PLANNER_INPUT, ['UAT-1', 'UAT-3']);
  assert.equal(result.ok, false);
});
