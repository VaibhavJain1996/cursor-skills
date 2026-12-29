import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runApprovalCli } from './lib/approval-flow.mjs';
import { signRunnerApproval } from './lib/hmac.mjs';
import { sha256File } from './lib/plan-hash.mjs';
import { makeTempDir, placeholderApprovers, VALID_PLAN, VALID_PLANNER_INPUT, writeFile } from './lib/test-helpers.mjs';

const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), 'approval.mjs');

function runCli(args, env = {}, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
    cwd,
  });
}

function setupWorkspace() {
  const root = makeTempDir();
  const spec = writeFile(path.join(root, 'e2e', 'specs', '149971-invoice-reconciliation.md'), VALID_PLAN);
  return { root, spec };
}

test('validate-input and validate succeed on fixtures', () => {
  const { root, spec } = setupWorkspace();
  const input = writeFile(path.join(root, 'e2e', '.runs', 'r1', 'planner-input.md'), VALID_PLANNER_INPUT);
  const inputResult = runApprovalCli(['validate-input', input, '--uats', 'UAT-1,UAT-2']);
  assert.equal(inputResult.code, 0, inputResult.message);
  const planResult = runApprovalCli(['validate', spec], { cwd: root, e2eRoot: path.join(root, 'e2e') });
  assert.equal(planResult.code, 0, planResult.message);
});

test('unauthorized git email is rejected', () => {
  const { root, spec } = setupWorkspace();
  const result = runApprovalCli(['approve', spec], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    gitEmail: 'stranger@example.com',
    approversPath: placeholderApprovers,
    env: {},
    runnerHost: false,
  });
  assert.equal(result.code, 1);
});

test('unapproved check is rejected', () => {
  const { spec } = setupWorkspace();
  const result = runApprovalCli(['check', spec], { runnerHost: false, env: {} });
  assert.equal(result.code, 1);
});

test('interactive allowlisted git email can approve and check', () => {
  const { root, spec } = setupWorkspace();
  const approve = runApprovalCli(['approve', spec], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    gitEmail: 'approver@example.com',
    approversPath: placeholderApprovers,
    env: {},
    runnerHost: false,
  });
  assert.equal(approve.code, 0, approve.message);
  const check = runApprovalCli(['check', spec], { runnerHost: false, env: {} });
  assert.equal(check.code, 0, check.message);
});

test('SHA mismatch after a plan edit fails check', () => {
  const { root, spec } = setupWorkspace();
  runApprovalCli(['approve', spec], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    gitEmail: 'approver@example.com',
    approversPath: placeholderApprovers,
    env: {},
    runnerHost: false,
  });
  fs.appendFileSync(spec, '\nedit\n');
  const check = runApprovalCli(['check', spec], { runnerHost: false, env: {} });
  assert.equal(check.code, 1);
  assert.match(check.message, /SHA-256 mismatch/);
});

test('mismatched --by exits 1', () => {
  const { root, spec } = setupWorkspace();
  const result = runApprovalCli(['approve', spec, '--by', 'second.approver@example.com'], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    gitEmail: 'approver@example.com',
    approversPath: placeholderApprovers,
    env: {},
    runnerHost: false,
  });
  assert.equal(result.code, 1);
});

test('--runner-id exits 2', () => {
  const { spec } = setupWorkspace();
  const result = runCli(['approve', spec, '--runner-id', 'x']);
  assert.equal(result.status, 2);
});

test('runner host rejects allowlisted git email without --runner-approval', () => {
  const { root, spec } = setupWorkspace();
  const marker = path.join(root, 'marker');
  fs.writeFileSync(marker, '');
  const viaMarker = runApprovalCli(['approve', spec], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    gitEmail: 'approver@example.com',
    markerPath: marker,
    env: {},
  });
  assert.equal(viaMarker.code, 1);
  assert.match(viaMarker.message, /runner host: approval requires a signed runner approval/);

  const viaEnv = runApprovalCli(['approve', spec], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    gitEmail: 'approver@example.com',
    markerPath: path.join(root, 'missing-marker'),
    env: { E2E_RUNNER_HOST: '1' },
  });
  assert.equal(viaEnv.code, 1);
});

test('valid HMAC runner approval is accepted; bad HMAC, expiry, and replay are rejected', () => {
  const { root, spec } = setupWorkspace();
  const secret = 'unit-test-secret';
  const issuedAt = new Date().toISOString();
  const fields = {
    storyId: '149971',
    specSha256: sha256File(spec),
    senderId: 'test-sender-id-1',
    senderEmail: 'approver@example.com',
    nonce: 'nonce-1',
    issuedAt,
  };
  const approvalPath = writeFile(
    path.join(root, 'e2e', '.runs', 'run-1', 'runner-approval.json'),
    JSON.stringify({ ...fields, hmac: signRunnerApproval(secret, fields) }),
  );
  const ctx = {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    runnerHost: false,
    approversPath: placeholderApprovers,
    env: { E2E_RUNNER_SECRET: secret },
  };
  const ok = runApprovalCli(['approve', spec, '--runner-approval', approvalPath], ctx);
  assert.equal(ok.code, 0, ok.message);

  const replay = runApprovalCli(['approve', spec, '--runner-approval', approvalPath], ctx);
  assert.equal(replay.code, 1);

  const badPath = writeFile(
    path.join(root, 'e2e', '.runs', 'run-1', 'runner-approval-bad.json'),
    JSON.stringify({ ...fields, nonce: 'nonce-2', hmac: '00' }),
  );
  const bad = runApprovalCli(['approve', spec, '--runner-approval', badPath], ctx);
  assert.equal(bad.code, 1);

  const expiredFields = { ...fields, nonce: 'nonce-3', issuedAt: '2020-01-01T00:00:00.000Z' };
  const expiredPath = writeFile(
    path.join(root, 'e2e', '.runs', 'run-1', 'runner-approval-expired.json'),
    JSON.stringify({ ...expiredFields, hmac: signRunnerApproval(secret, expiredFields) }),
  );
  const expired = runApprovalCli(['approve', spec, '--runner-approval', expiredPath], ctx);
  assert.equal(expired.code, 1);

  const noSecret = runApprovalCli(['approve', spec, '--runner-approval', approvalPath], {
    ...ctx,
    env: {},
  });
  assert.equal(noSecret.code, 1);
});

test('chat-sender-email fallback works when sender id is unmatched', () => {
  const { root, spec } = setupWorkspace();
  const secret = 'unit-test-secret';
  const fields = {
    storyId: '149971',
    specSha256: sha256File(spec),
    senderId: 'unknown-id',
    senderEmail: 'approver@example.com',
    nonce: 'nonce-email',
    issuedAt: new Date().toISOString(),
  };
  const approvalPath = writeFile(
    path.join(root, 'e2e', '.runs', 'run-2', 'runner-approval.json'),
    JSON.stringify({ ...fields, hmac: signRunnerApproval(secret, fields) }),
  );
  const result = runApprovalCli(['approve', spec, '--runner-approval', approvalPath], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    runnerHost: false,
    approversPath: placeholderApprovers,
    env: { E2E_RUNNER_SECRET: secret },
  });
  assert.equal(result.code, 0, result.message);
  const sidecar = JSON.parse(fs.readFileSync(spec.replace(/\.md$/, '.approval.json'), 'utf8'));
  assert.equal(sidecar.identity_source, 'chat-sender-email');
});

test('runner-host check without secret fails closed; signed sidecar is required', () => {
  const { root, spec } = setupWorkspace();
  const secret = 'unit-test-secret';
  const fields = {
    storyId: '149971',
    specSha256: sha256File(spec),
    senderId: 'test-sender-id-1',
    senderEmail: 'approver@example.com',
    nonce: 'nonce-host',
    issuedAt: new Date().toISOString(),
  };
  const approvalPath = writeFile(
    path.join(root, 'e2e', '.runs', 'run-3', 'runner-approval.json'),
    JSON.stringify({ ...fields, hmac: signRunnerApproval(secret, fields) }),
  );
  const approve = runApprovalCli(['approve', spec, '--runner-approval', approvalPath], {
    cwd: root,
    e2eRoot: path.join(root, 'e2e'),
    runnerHost: true,
    runnerApproversPath: placeholderApprovers,
    env: { E2E_RUNNER_SECRET: secret, E2E_RUNNER_HOST: '1' },
  });
  assert.equal(approve.code, 0, approve.message);

  const closed = runApprovalCli(['check', spec], {
    runnerHost: true,
    env: { E2E_RUNNER_HOST: '1' },
  });
  assert.equal(closed.code, 1);
  assert.match(closed.message, /runner host: check must be run by the harness/);

  const ok = runApprovalCli(['check', spec], {
    runnerHost: true,
    env: { E2E_RUNNER_HOST: '1', E2E_RUNNER_SECRET: secret },
  });
  assert.equal(ok.code, 0, ok.message);
});
