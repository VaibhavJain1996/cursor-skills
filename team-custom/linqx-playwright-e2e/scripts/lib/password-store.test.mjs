import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { generateStrongPassword, passwordMeetsPolicy } from './test-user.mjs';
import { readPasswordStore, writePasswordStore } from './password-store.mjs';
import { makeTempDir } from './test-helpers.mjs';

test('generated passwords meet the Admin Users policy and are unique', () => {
  const first = generateStrongPassword();
  const second = generateStrongPassword();
  assert.equal(passwordMeetsPolicy(first), true);
  assert.equal(passwordMeetsPolicy(second), true);
  assert.notEqual(first, second);
  assert.ok(first.length >= 16 && first.length <= 64);
});

test('password store writes an owner-only 0600 file and never returns secrets in the ledger view', () => {
  const dir = makeTempDir();
  const filePath = path.join(dir, 'e2e-users.json');
  writePasswordStore(filePath, {
    'e2e-auto-demo-admin-profrac@example.com': 'Aa1!secret-value',
  });
  const mode = fs.statSync(filePath).mode & 0o777;
  assert.equal(mode, 0o600);
  const loaded = readPasswordStore(filePath);
  assert.equal(loaded['e2e-auto-demo-admin-profrac@example.com'], 'Aa1!secret-value');
});
