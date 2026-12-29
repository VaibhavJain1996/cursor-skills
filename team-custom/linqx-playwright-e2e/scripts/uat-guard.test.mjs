import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pluginRoot } from './lib/test-helpers.mjs';

const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), 'uat-guard.mjs');
const fixtures = path.join(pluginRoot, 'scripts', 'fixtures', 'prototype');

test('uat-guard CLI allows locator fixes and rejects matcher edits', () => {
  const allowed = spawnSync(process.execPath, [cli, path.join(fixtures, 'baseline.spec.ts'), path.join(fixtures, 'locator-fix.spec.ts')], {
    encoding: 'utf8',
  });
  assert.equal(allowed.status, 0, allowed.stderr);
  const rejected = spawnSync(process.execPath, [cli, path.join(fixtures, 'baseline.spec.ts'), path.join(fixtures, 'matcher-edit.spec.ts')], {
    encoding: 'utf8',
  });
  assert.equal(rejected.status, 11);
});
