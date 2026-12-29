import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_HEALER_ATTEMPTS, getSpecState, readHealerMeta, setSpecState, writeHealerMeta } from './healer-state.mjs';
import { makeTempDir } from './test-helpers.mjs';

test('healer meta round-trips and cap is 3', () => {
  assert.equal(MAX_HEALER_ATTEMPTS, 3);
  const root = makeTempDir();
  const meta = readHealerMeta(root, 'run-1');
  setSpecState(meta, 'spec.ts', { attempts: 2 });
  writeHealerMeta(root, 'run-1', meta);
  assert.equal(getSpecState(readHealerMeta(root, 'run-1'), 'spec.ts').attempts, 2);
});
