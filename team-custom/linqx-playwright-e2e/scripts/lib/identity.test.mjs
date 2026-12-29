import test from 'node:test';
import assert from 'node:assert/strict';
import { emailsEqual, readGitEmail } from './identity.mjs';

test('injected git email is trimmed', () => {
  assert.equal(readGitEmail({ gitEmail: '  approver@example.com  ' }), 'approver@example.com');
});

test('email compare is case-insensitive', () => {
  assert.equal(emailsEqual('Approver@Example.COM', 'approver@example.com'), true);
});
