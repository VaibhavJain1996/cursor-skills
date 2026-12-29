import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { sha256File } from './plan-hash.mjs';
import { buildSidecar, checkSidecar, writeSidecar } from './sidecar.mjs';
import { makeTempDir, writeFile } from './test-helpers.mjs';

test('check rejects SHA mismatch after a plan edit', () => {
  const dir = makeTempDir();
  const spec = writeFile(path.join(dir, '149971-invoice.md'), 'original\n');
  writeSidecar(
    spec,
    buildSidecar({
      approved_by: 'approver@example.com',
      identity_source: 'git-email',
      sha256: sha256File(spec),
      runnerHost: false,
      storyId: '149971',
    }),
  );
  writeFile(spec, 'edited\n');
  const result = checkSidecar({ specPath: spec, runnerHost: false, storyId: '149971' });
  assert.equal(result.ok, false);
  assert.match(result.reason, /SHA-256 mismatch/);
});

test('runner host rejects a hand-written sidecar without sidecarHmac', () => {
  const dir = makeTempDir();
  const spec = writeFile(path.join(dir, '149971-invoice.md'), 'original\n');
  writeSidecar(spec, {
    status: 'approved',
    approved_by: 'approver@example.com',
    identity_source: 'git-email',
    approved_at: '2026-12-29T11:00:00.000Z',
    sha256: sha256File(spec),
  });
  const result = checkSidecar({
    specPath: spec,
    runnerHost: true,
    secret: 'unit-test-secret',
    storyId: '149971',
  });
  assert.equal(result.ok, false);
});
