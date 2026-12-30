import test from 'node:test';
import assert from 'node:assert/strict';
import { e2eUserEmail, e2eUserPrefix, findReusableUser, isE2ePrefixedUser } from './test-user.mjs';

test('predictable prefix is e2e-auto-<slug>', () => {
  assert.equal(e2eUserPrefix('invoice-reconciliation'), 'e2e-auto-invoice-reconciliation');
  assert.equal(e2eUserEmail({ slug: 'invoice-reconciliation', role: 'Admin', org: 'ProFrac' }), 'e2e-auto-invoice-reconciliation-admin-profrac@example.com');
});

test('only e2e-auto- users are treated as automation users', () => {
  assert.equal(isE2ePrefixedUser('e2e-auto-invoice-admin-profrac@example.com'), true);
  assert.equal(isE2ePrefixedUser('qa.superadmin@example.com'), false);
  assert.equal(isE2ePrefixedUser('other-user@example.com'), false);
});

test('reuse matches an existing e2e user with the same role and org', () => {
  const users = [
    { userName: 'someone@example.com', organization: 'ProFrac', authorities: ['ROLE_ADMIN'] },
    {
      userName: 'e2e-auto-invoice-reconciliation-admin-profrac@example.com',
      organization: 'ProFrac',
      authorities: ['ROLE_ADMIN'],
    },
  ];
  const found = findReusableUser(users, {
    slug: 'invoice-reconciliation',
    role: 'Admin',
    org: 'ProFrac',
  });
  assert.equal(found.userName, 'e2e-auto-invoice-reconciliation-admin-profrac@example.com');
});

test('reuse ignores non-prefixed users even when role and org match', () => {
  const found = findReusableUser(
    [{ userName: 'real.admin@example.com', organization: 'ProFrac', authorities: ['ROLE_ADMIN'] }],
    { slug: 'invoice-reconciliation', role: 'Admin', org: 'ProFrac' },
  );
  assert.equal(found, null);
});
