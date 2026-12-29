import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createGitOps } from './git-ops.mjs';
import { runTerminalCleanup } from './terminal-cleanup.mjs';
import { initStoryRepo } from './git-test-helpers.mjs';
import { writeFile } from './test-helpers.mjs';

test('terminal cleanup copies leftovers, restores tracked files, and never uses reset --hard', () => {
  const { repo, e2eRoot } = initStoryRepo();
  const git = createGitOps({ cwd: repo });
  git.createBranch('149971-invoice-reconciliation-e2e', 'playwright_exploration');
  writeFile(path.join(repo, 'e2e', 'specs', '149971-invoice-reconciliation.md'), 'changed plan\n');
  writeFile(path.join(repo, 'e2e', 'tests', 'new.spec.ts'), 'untracked\n');
  const result = runTerminalCleanup({
    repoRoot: repo,
    e2eRoot,
    runId: '149971-20261229-153000',
    git,
    storyBranch: '149971-invoice-reconciliation-e2e',
  });
  assert.equal(git.statusPorcelain(), '');
  assert.equal(git.currentBranch(), 'playwright_exploration');
  assert.equal(fs.existsSync(path.join(result.leftovers, 'e2e', 'tests', 'new.spec.ts')), true);
  assert.equal(fs.existsSync(path.join(repo, 'e2e', 'tests', 'new.spec.ts')), false);
});
