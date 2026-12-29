import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

test('reference prototype checker passes seeded cases', () => {
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-prototype.mjs');
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /prototype check ok/);
});
