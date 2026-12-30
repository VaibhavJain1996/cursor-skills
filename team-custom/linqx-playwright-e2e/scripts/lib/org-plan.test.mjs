import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ORG } from './org-slug.mjs';
import {
  collectPlanOrgs,
  extractOrgsFromStory,
  resolveStoryOrg,
  switchOrder,
} from './org-plan.mjs';

test('story with no org mention defaults to PlaywrightAutomation', () => {
  assert.equal(resolveStoryOrg('Invoice list is visible'), DEFAULT_ORG);
  assert.deepEqual(extractOrgsFromStory('Invoice list is visible'), [DEFAULT_ORG]);
});

test('story org field is read from Organization: lines', () => {
  const text = 'Organization: ProFrac\nThe ticket list loads.';
  assert.equal(resolveStoryOrg(text), 'ProFrac');
  assert.deepEqual(extractOrgsFromStory(text), ['ProFrac']);
});

test('two orgs in the same story are both collected', () => {
  const text = 'Organization: PlaywrightAutomation\nThen switch to Organization: ProFrac for the operator view.';
  assert.deepEqual(extractOrgsFromStory(text), ['PlaywrightAutomation', 'ProFrac']);
});

test('plan lists orgs needed and a stable switch order ending at the default org', () => {
  const markdown = `# Story

**Org:** PlaywrightAutomation

### Scenario A
**Org:** PlaywrightAutomation

### Scenario B
**Org:** ProFrac
`;
  assert.deepEqual(collectPlanOrgs(markdown), ['PlaywrightAutomation', 'ProFrac']);
  assert.deepEqual(switchOrder(['PlaywrightAutomation', 'ProFrac']), [
    'PlaywrightAutomation',
    'ProFrac',
    'PlaywrightAutomation',
  ]);
});

test('switch order for a single non-default org still restores PlaywrightAutomation', () => {
  assert.deepEqual(switchOrder(['ProFrac']), ['ProFrac', 'PlaywrightAutomation']);
});
