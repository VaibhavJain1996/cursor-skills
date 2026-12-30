import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAdoGitPat, resolveAdoReadPat } from './ado-pat.mjs';

test('work-item reads default to ADO_FULL_ACCESS_PAT', () => {
  assert.equal(resolveAdoReadPat({ ADO_FULL_ACCESS_PAT: 'full-pat' }), 'full-pat');
});

test('ADO_READONLY_PAT overrides the full-access PAT when set', () => {
  assert.equal(
    resolveAdoReadPat({ ADO_READONLY_PAT: 'read-pat', ADO_FULL_ACCESS_PAT: 'full-pat' }),
    'read-pat',
  );
});

test('AZURE_DEVOPS_PAT is not used for work-item reads', () => {
  assert.equal(resolveAdoReadPat({ AZURE_DEVOPS_PAT: 'legacy-pat' }), '');
});

test('git operations use ADO_GIT', () => {
  assert.equal(resolveAdoGitPat({ ADO_GIT: 'git-pat' }), 'git-pat');
});

test('ADO_GIT wins over the older runner git PAT name', () => {
  assert.equal(resolveAdoGitPat({ ADO_GIT: 'git-pat', E2E_RUNNER_GIT_PAT: 'old-git' }), 'git-pat');
});
