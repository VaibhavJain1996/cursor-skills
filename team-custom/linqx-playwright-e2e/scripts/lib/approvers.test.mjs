import test from 'node:test';
import assert from 'node:assert/strict';
import { loadApprovers, matchApproverByEmail, matchApproverById, matchChatSender, resolveApproversPath } from './approvers.mjs';
import { placeholderApprovers } from './test-helpers.mjs';

test('interactive default path is e2e/.approvers.json', () => {
  const resolved = resolveApproversPath({ runnerHost: false, env: {}, cwd: '/repo' });
  assert.equal(resolved, '/repo/e2e/.approvers.json');
});

test('E2E_APPROVERS_FILE overrides the interactive default', () => {
  const resolved = resolveApproversPath({
    runnerHost: false,
    env: { E2E_APPROVERS_FILE: '/tmp/placeholder-approvers.json' },
    cwd: '/repo',
  });
  assert.equal(resolved, '/tmp/placeholder-approvers.json');
});

test('runner host ignores E2E_APPROVERS_FILE', () => {
  const resolved = resolveApproversPath({
    runnerHost: true,
    env: { E2E_APPROVERS_FILE: '/tmp/placeholder-approvers.json' },
    cwd: '/repo',
  });
  assert.equal(resolved, '/etc/e2e-approvers.json');
});

test('ids match exactly and emails match case-insensitively; names never match', () => {
  const approvers = loadApprovers(placeholderApprovers);
  assert.ok(matchApproverById(approvers, 'test-sender-id-1'));
  assert.equal(matchApproverById(approvers, 'TEST-SENDER-ID-1'), null);
  assert.ok(matchApproverByEmail(approvers, 'Approver@Example.COM'));
  assert.equal(matchApproverByEmail(approvers, 'Example Approver'), null);
});

test('chat sender matches id first, then email', () => {
  const approvers = loadApprovers(placeholderApprovers);
  const byId = matchChatSender(approvers, { senderId: 'test-sender-id-1', senderEmail: 'nobody@example.com' });
  assert.equal(byId.identity_source, 'chat-sender-id');
  const byEmail = matchChatSender(approvers, { senderId: 'missing', senderEmail: 'approver@example.com' });
  assert.equal(byEmail.identity_source, 'chat-sender-email');
});
