import test from 'node:test';
import assert from 'node:assert/strict';
import { isIssuedAtFresh, signRunnerApproval, verifyRunnerApproval, verifySidecarHmac, signSidecar } from './hmac.mjs';

const secret = 'unit-test-secret';
const fields = {
  storyId: '149971',
  specSha256: 'abc',
  senderId: 'test-sender-id-1',
  senderEmail: 'approver@example.com',
  nonce: 'n-1',
  issuedAt: '2026-12-29T11:00:00.000Z',
};

test('runner approval HMAC verifies and rejects tampering', () => {
  const hmac = signRunnerApproval(secret, fields);
  assert.equal(verifyRunnerApproval(secret, fields, hmac), true);
  assert.equal(verifyRunnerApproval(secret, { ...fields, nonce: 'n-2' }, hmac), false);
});

test('sidecar HMAC verifies', () => {
  const sidecar = { storyId: '149971', sha256: 'abc', approved_by: 'approver@example.com', approved_at: fields.issuedAt };
  const hmac = signSidecar(secret, sidecar);
  assert.equal(verifySidecarHmac(secret, sidecar, hmac), true);
});

test('issuedAt TTL is 10 minutes', () => {
  const now = Date.parse('2026-12-29T11:09:59.000Z');
  assert.equal(isIssuedAtFresh('2026-12-29T11:00:00.000Z', now), true);
  assert.equal(isIssuedAtFresh('2026-12-29T11:00:00.000Z', Date.parse('2026-12-29T11:10:00.000Z')), false);
});
