import test from 'node:test';
import assert from 'node:assert/strict';
import { checkExpiryOrContinue, EXPIRY_CHECK_MS } from './expiry.mjs';
import { createInitialState, enterPause } from './run-state.mjs';

test('expiry is checked on a 15-minute interval', () => {
  assert.equal(EXPIRY_CHECK_MS, 15 * 60 * 1000);
});

test('late commands after expiry get the spec reply', () => {
  const start = new Date('2026-12-29T00:00:00Z');
  const state = enterPause(createInitialState({ runId: '1-x', storyId: '149971', now: start }), 'awaiting_review', start);
  const result = checkExpiryOrContinue(state, new Date('2027-01-02T00:00:00Z'));
  assert.equal(result.expired, true);
  assert.equal(result.reply, 'US #149971 expired');
});
