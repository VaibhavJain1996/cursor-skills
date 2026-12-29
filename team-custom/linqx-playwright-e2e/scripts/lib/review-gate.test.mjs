import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateApproved, evaluateChanges } from './review-gate.mjs';
import { evaluatePush } from './push-gate.mjs';

test('Approved requires awaiting_review and matching plan hash', () => {
  assert.equal(evaluateApproved({ state: { status: 'running', planSha256: 'a' }, currentPlanSha256: 'a' }).ok, false);
  assert.equal(evaluateApproved({ state: { status: 'awaiting_review', planSha256: 'a' }, currentPlanSha256: 'b' }).repost, true);
  assert.equal(evaluateApproved({ state: { status: 'awaiting_review', planSha256: 'a' }, currentPlanSha256: 'a' }).ok, true);
});

test('Push is isolated to awaiting_handoff', () => {
  assert.equal(evaluatePush({ state: { status: 'awaiting_review' } }).ok, false);
  assert.equal(evaluatePush({ state: { status: 'awaiting_handoff' } }).ok, true);
  assert.equal(evaluateChanges({ state: { status: 'awaiting_review' } }).ok, true);
});
