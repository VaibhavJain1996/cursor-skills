import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildStoryJson, fetchAdoStory, parseUatsFromStory } from './ado-story.mjs';

const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

test('parses UAT criteria and builds story.json with slug paths', () => {
  const uats = parseUatsFromStory({
    'Microsoft.VSTS.Common.AcceptanceCriteria': '[UAT-1] heading is visible\n[UAT-2] total is shown',
  });
  assert.equal(uats.length, 2);
  const story = buildStoryJson({
    id: '149971',
    title: 'Invoice Reconciliation!',
    uats,
    runId: '149971-20261229-153000',
  });
  assert.equal(story.slug, 'invoice-reconciliation');
  assert.equal(story.paths.plan, 'e2e/specs/149971-invoice-reconciliation.md');
  assert.equal(story.orgName, 'PlaywrightAutomation');
  assert.ok(story.storySha256);
});

test('numbered sections yield all 22 criteria even when two UAT tags appear', () => {
  const text = fs.readFileSync(path.join(fixtures, 'numbered-ac-story.txt'), 'utf8');
  const uats = parseUatsFromStory({
    'Microsoft.VSTS.Common.AcceptanceCriteria': text,
  });
  assert.equal(uats.length, 22);
  assert.equal(uats[0].n, 1);
  assert.match(uats[0].text, /Field Ticket list/);
  assert.equal(uats[21].n, 22);
  assert.match(uats[21].text, /Logout/);
});

test('ADO fetch uses a mock and never needs a real network', async () => {
  const story = await fetchAdoStory({
    storyId: '149971',
    pat: 'test-pat',
    fetchImpl: async (url, opts) => {
      assert.match(url, /workitems\/149971/);
      assert.match(opts.headers.Authorization, /^Basic /);
      return {
        ok: true,
        json: async () => ({
          id: 149971,
          fields: {
            'System.Title': 'Invoice reconciliation',
            'Microsoft.VSTS.Common.AcceptanceCriteria': '[UAT-1] heading is visible',
          },
        }),
      };
    },
  });
  assert.equal(story.title, 'Invoice reconciliation');
});
