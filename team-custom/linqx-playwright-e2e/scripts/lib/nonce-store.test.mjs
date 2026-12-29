import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { isNonceUsed, nonceStorePath, recordNonce } from './nonce-store.mjs';
import { makeTempDir } from './test-helpers.mjs';

test('nonce replay is detected after record', () => {
  const root = makeTempDir();
  const filePath = nonceStorePath(root, 'run-1');
  assert.equal(isNonceUsed(filePath, 'abc'), false);
  recordNonce(filePath, 'abc');
  assert.equal(isNonceUsed(filePath, 'abc'), true);
  assert.equal(path.basename(filePath), 'used-nonces');
});
