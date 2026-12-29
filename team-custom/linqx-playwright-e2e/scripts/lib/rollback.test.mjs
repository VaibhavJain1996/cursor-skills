import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { backupSpec, restoreBackup } from './rollback.mjs';
import { makeTempDir, writeFile } from './test-helpers.mjs';

test('rollback restores the backup copy', () => {
  const dir = makeTempDir();
  const spec = writeFile(path.join(dir, 'a.spec.ts'), 'before\n');
  const backup = path.join(dir, 'backup.ts');
  backupSpec(spec, backup);
  writeFile(spec, 'after\n');
  restoreBackup(backup, spec);
  assert.equal(fs.readFileSync(spec, 'utf8'), 'before\n');
});
