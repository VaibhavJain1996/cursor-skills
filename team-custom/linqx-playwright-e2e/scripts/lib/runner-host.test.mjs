import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isRunnerHost } from './runner-host.mjs';
import { makeTempDir } from './test-helpers.mjs';

test('marker file alone marks a runner host', () => {
  const dir = makeTempDir();
  const marker = path.join(dir, 'e2e-runner-host');
  fs.writeFileSync(marker, '');
  assert.equal(isRunnerHost({ env: {}, markerPath: marker }), true);
});

test('non-empty E2E_RUNNER_HOST marks a runner host without the marker file', () => {
  assert.equal(isRunnerHost({ env: { E2E_RUNNER_HOST: '1' }, markerPath: '/no/such/marker' }), true);
});

test('neither marker nor env is interactive mode', () => {
  assert.equal(isRunnerHost({ env: {}, markerPath: '/no/such/marker' }), false);
});
