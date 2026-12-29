import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRunId, timestampFromRunId } from './run-id.mjs';

test('runId is story-id plus UTC YYYYMMDD-HHmmss', () => {
  const runId = generateRunId('149971', new Date('2026-12-29T15:30:00Z'));
  assert.equal(runId, '149971-20261229-153000');
  assert.equal(timestampFromRunId(runId), '20261229-153000');
});

test('runId rejects a non-numeric story id', () => {
  assert.throws(() => generateRunId('US-1'), /numeric/);
});
