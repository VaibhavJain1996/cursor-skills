import test from 'node:test';
import assert from 'node:assert/strict';
import { sha256Text } from './plan-hash.mjs';

test('sha256 is stable and changes when the plan changes', () => {
  const a = sha256Text('plan-a');
  const b = sha256Text('plan-a');
  const c = sha256Text('plan-b');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /^[a-f0-9]{64}$/);
});
