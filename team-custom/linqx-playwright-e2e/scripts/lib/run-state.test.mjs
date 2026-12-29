import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, enterPause, isExpired, nextStage, ORDERED_STAGES } from './run-state.mjs';

test('ordered stages match spec Sec 8.2', () => {
  assert.deepEqual(ORDERED_STAGES, [
    'preflight',
    'context',
    'branch',
    'brainstorm',
    'adapter',
    'planner',
    'review',
    'generate',
    'verify_heal',
    'report',
    'handoff',
  ]);
  assert.equal(nextStage('context'), 'branch');
  assert.equal(nextStage('handoff'), null);
});

test('pause statuses expire after 72h', () => {
  const start = new Date('2026-12-29T00:00:00Z');
  const paused = enterPause(createInitialState({ runId: '1-20261229-000000', storyId: '1', now: start }), 'awaiting_review', start);
  assert.equal(isExpired(paused, new Date('2026-12-31T23:00:00Z')), false);
  assert.equal(isExpired(paused, new Date('2027-01-01T00:00:00Z')), true);
});
