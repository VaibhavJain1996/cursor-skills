import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checkRunnerSetup } from './setup-checks.mjs';
import { makeTempDir, writeFile } from './test-helpers.mjs';

test('setup fails when VM git email matches an approver', () => {
  const dir = makeTempDir();
  const marker = writeFile(path.join(dir, 'e2e-runner-host'), '');
  const approvers = writeFile(
    path.join(dir, 'approvers.json'),
    JSON.stringify({ approvers: [{ name: 'Example', ids: ['id-1'], emails: ['approver@example.com'] }] }),
  );
  fs.chmodSync(marker, 0o644);
  fs.chmodSync(approvers, 0o644);
  const result = checkRunnerSetup({
    markerPath: marker,
    approversPath: approvers,
    gitEmail: 'approver@example.com',
    statSync: () => ({ mode: 0o100644, uid: 0 }),
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /non-approver/);
});

test('setup passes for a non-approver bot email', () => {
  const dir = makeTempDir();
  const marker = writeFile(path.join(dir, 'e2e-runner-host'), '');
  const approvers = writeFile(
    path.join(dir, 'approvers.json'),
    JSON.stringify({ approvers: [{ name: 'Example', ids: ['id-1'], emails: ['approver@example.com'] }] }),
  );
  const result = checkRunnerSetup({
    markerPath: marker,
    approversPath: approvers,
    gitEmail: 'e2e-runner-bot@example.com',
    statSync: () => ({ mode: 0o100644, uid: 0 }),
  });
  assert.equal(result.ok, true, result.errors.join('\n'));
});
