import test from 'node:test';
import assert from 'node:assert/strict';
import { parseArgs, runnerFlagsRejected } from './cli-args.mjs';

test('runner flags other than --runner-approval are rejected', () => {
  const parsed = parseArgs(['approve', 'plan.md', '--runner-id', 'x', '--runner-approval', 'a.json']);
  assert.deepEqual(runnerFlagsRejected(parsed.flags), ['runner-id']);
});
