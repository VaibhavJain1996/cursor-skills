import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { appendAudit } from './audit-log.mjs';
import { makeTempDir } from './test-helpers.mjs';

test('audit log never writes secret fields', () => {
  const dir = makeTempDir();
  const filePath = path.join(dir, 'audit.jsonl');
  appendAudit(filePath, {
    event: 'approve',
    identity_source: 'git-email',
    E2E_RUNNER_SECRET: 'should-not-appear',
    hmac: 'should-not-appear',
  });
  const text = fs.readFileSync(filePath, 'utf8');
  assert.match(text, /git-email/);
  assert.equal(text.includes('should-not-appear'), false);
});
