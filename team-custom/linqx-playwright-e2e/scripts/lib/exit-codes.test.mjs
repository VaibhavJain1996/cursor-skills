import test from 'node:test';
import assert from 'node:assert/strict';
import { EXIT_FAIL, EXIT_HEALER_CAP, EXIT_OK, EXIT_UAT_VIOLATION, EXIT_USAGE } from './exit-codes.mjs';

test('exit codes match spec Sec 5.1', () => {
  assert.equal(EXIT_OK, 0);
  assert.equal(EXIT_FAIL, 1);
  assert.equal(EXIT_USAGE, 2);
  assert.equal(EXIT_HEALER_CAP, 10);
  assert.equal(EXIT_UAT_VIOLATION, 11);
});
