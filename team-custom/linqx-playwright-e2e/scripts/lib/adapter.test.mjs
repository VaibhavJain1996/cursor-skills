import test from 'node:test';
import assert from 'node:assert/strict';
import { appendReviewerChangeRequest, buildPlannerInput } from './adapter.mjs';
import { validatePlannerInput } from './validate-input.mjs';

const story = {
  id: '149971',
  title: 'Invoice reconciliation',
  slug: 'invoice-reconciliation',
  baseUrl: 'https://ops-qa.fracpro.ai',
  designDoc: 'docs/designs/149971/approved.md',
  uats: [
    { n: 1, text: 'heading is visible' },
    { n: 2, text: 'total is shown' },
  ],
  paths: {
    seed: 'e2e/tests/seed.spec.ts',
    plan: 'e2e/specs/149971-invoice-reconciliation.md',
    testsDir: 'e2e/tests/149971-invoice-reconciliation',
  },
};

test('adapter emits the six required headings and copies harness slug paths', () => {
  const markdown = buildPlannerInput({
    story,
    brainstormMd: 'Happy path: open the invoice list.\nEdge: empty list.',
  });
  const result = validatePlannerInput(markdown, ['UAT-1', 'UAT-2']);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.match(markdown, /e2e\/specs\/149971-invoice-reconciliation\.md/);
  assert.match(markdown, /PlaywrightAutomation/);
});

test('reviewer change requests heading is permitted', () => {
  const first = buildPlannerInput({ story, brainstormMd: 'notes' });
  const updated = appendReviewerChangeRequest(first, {
    sender: 'approver@example.com',
    notes: 'Add a negative case',
    at: '2026-12-29T00:00:00.000Z',
  });
  assert.match(updated, /## Reviewer Change Requests/);
  assert.equal(validatePlannerInput(updated, ['UAT-1', 'UAT-2']).ok, true);
});
