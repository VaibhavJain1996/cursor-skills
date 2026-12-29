import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { BRAINSTORMING_MISSING, checkLinqxDependencies } from './deps-check.mjs';
import { makeTempDir, writeFile } from './test-helpers.mjs';

test('missing brainstorming aborts with the spec message', () => {
  const root = makeTempDir();
  const result = checkLinqxDependencies({ searchRoots: [root] });
  assert.equal(result.ok, false);
  assert.equal(result.errors[0], BRAINSTORMING_MISSING);
});

test('brainstorming present and branching >= 1.4.0 passes', () => {
  const root = makeTempDir();
  writeFile(path.join(root, 'superpowers', 'skills', 'brainstorming', 'SKILL.md'), '# brainstorming\n');
  writeFile(
    path.join(root, 'linqx-branching-strategy', 'skills', 'linqx-branching-strategy', 'SKILL.md'),
    '---\nversion: 1.5.0\n---\n',
  );
  const result = checkLinqxDependencies({ searchRoots: [root] });
  assert.equal(result.ok, true);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.branchingVersion, '1.5.0');
});

test('branching below 1.4.0 warns without failing brainstorming', () => {
  const root = makeTempDir();
  writeFile(path.join(root, 'brainstorming', 'SKILL.md'), '# brainstorming\n');
  writeFile(path.join(root, 'linqx-branching-strategy', 'SKILL.md'), '---\nversion: 1.3.0\n---\n');
  const result = checkLinqxDependencies({ searchRoots: [root] });
  assert.equal(result.ok, true);
  assert.match(result.warnings[0], /1\.4\.0/);
});
