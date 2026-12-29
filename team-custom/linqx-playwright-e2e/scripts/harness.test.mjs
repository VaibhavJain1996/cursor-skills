import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHarness } from './lib/harness.mjs';
import { createGitOps } from './lib/git-ops.mjs';
import { buildStoryJson } from './lib/ado-story.mjs';
import { initStoryRepo } from './lib/git-test-helpers.mjs';
import { placeholderApprovers, VALID_PLAN, writeFile } from './lib/test-helpers.mjs';
import { readLock } from './lib/active-lock.mjs';
import { sha256File } from './lib/plan-hash.mjs';

function makeCli(repo) {
  return {
    async run({ prompt }) {
      const runMatch = prompt.match(/runId ([0-9-]+)/);
      const runId = runMatch?.[1];
      if (prompt.includes('Stage S1')) {
        writeFile(path.join(repo, 'e2e', '.runs', runId, 'brainstorm.md'), 'Happy path for invoice list.\n');
        return { code: 0 };
      }
      if (prompt.includes('Stage S2')) {
        writeFile(path.join(repo, 'e2e', 'specs', '149971-invoice-reconciliation.md'), VALID_PLAN);
        return { code: 0 };
      }
      if (prompt.includes('Stage S3')) {
        writeFile(
          path.join(repo, 'e2e', 'tests', '149971-invoice-reconciliation', 'heading.spec.ts'),
          "import { test, expect } from '../../fixtures/test';\ntest('heading', { tag: ['@story-149971', '@uat-1', '@readonly'] }, async ({ authenticatedPage }) => {\n  // [UAT-1]\n  await expect(authenticatedPage.getByRole('heading')).toBeVisible();\n});\n",
        );
        return { code: 0 };
      }
      return { code: 0 };
    },
  };
}

function makeApproval(repo) {
  return {
    validateInput() {
      return { code: 0, message: 'ok' };
    },
    validate(specPath) {
      return fs.existsSync(specPath) ? { code: 0, message: 'ok' } : { code: 1, message: 'missing plan' };
    },
    check() {
      return { code: 0, message: 'ok' };
    },
    approve(specPath) {
      writeFile(`${specPath.replace(/\.md$/, '')}.approval.json`, JSON.stringify({ status: 'approved', sha256: sha256File(specPath) }));
      return { code: 0, message: 'approved' };
    },
  };
}

test('runner happy path stops at review, approves, then waits for Push', async () => {
  const { repo, e2eRoot } = initStoryRepo();
  const posts = [];
  const harness = createHarness({
    repoRoot: repo,
    e2eRoot,
    env: { E2E_RUNNER_SECRET: 'test-secret', E2E_RUNNER_GIT_PAT: 'git-pat', ADO_READONLY_PAT: 'ado-pat' },
    git: createGitOps({ cwd: repo }),
    ado: {
      async fetchStory() {
        return {
          id: '149971',
          title: 'Invoice reconciliation',
          uats: [{ n: 1, text: 'heading is visible' }],
        };
      },
      buildStory: buildStoryJson,
      async createPullRequest() {
        return { url: 'https://dev.azure.com/example/pr/1' };
      },
    },
    cli: makeCli(repo),
    chat: { async post(message) { posts.push(message); } },
    playwright: { async run() { return { failedSpecs: [] }; } },
    approval: makeApproval(repo),
    healerGuard: { before() { return { code: 0 }; }, after() { return { code: 0 }; } },
    summary: { run() { return { message: 'passed: 1' }; } },
    approversPath: placeholderApprovers,
    now: () => new Date('2026-12-29T15:30:00Z'),
  });

  const sender = { senderId: 'test-sender-id-1', senderEmail: 'approver@example.com' };
  const started = await harness.handleIncoming('Run 149971', sender);
  assert.equal(started.state.status, 'awaiting_review', started.reply);
  assert.ok(readLock(e2eRoot));
  assert.equal(fs.existsSync(path.join(e2eRoot, '.runs', started.state.runId, 'story.json')), true);

  const refused = await harness.handleIncoming('Run 149971', sender);
  assert.match(refused.reply, /awaiting review/);

  const approved = await harness.handleIncoming('Approved 149971', sender);
  assert.equal(approved.state.status, 'awaiting_handoff');
  assert.equal(fs.existsSync(path.join(e2eRoot, '.runs', approved.state.runId, 'runner-approval.json')), false);

  const pushed = await harness.handleIncoming('Push 149971', sender);
  assert.equal(pushed.state.status, 'completed');
  assert.equal(readLock(e2eRoot), null);
});

test('unauthorized sender is refused', async () => {
  const { repo, e2eRoot } = initStoryRepo();
  const harness = createHarness({
    repoRoot: repo,
    e2eRoot,
    env: {},
    git: createGitOps({ cwd: repo }),
    ado: { fetchStory: async () => ({}), buildStory: buildStoryJson, createPullRequest: async () => ({}) },
    cli: { run: async () => ({ code: 0 }) },
    chat: { post: async () => {} },
    playwright: { run: async () => ({}) },
    approval: makeApproval(repo),
    healerGuard: { before() { return { code: 0 }; }, after() { return { code: 0 }; } },
    summary: { run() { return { message: '' }; } },
    approversPath: placeholderApprovers,
  });
  const result = await harness.handleIncoming('Run 149971', { senderId: 'nope', senderEmail: 'stranger@example.com' });
  assert.match(result.reply, /not allowlisted/);
});

test('S1 missing story.json path is a brainstorm failure when CLI writes nothing', async () => {
  const { repo, e2eRoot } = initStoryRepo();
  const harness = createHarness({
    repoRoot: repo,
    e2eRoot,
    env: { E2E_RUNNER_SECRET: 'x' },
    git: createGitOps({ cwd: repo }),
    ado: {
      async fetchStory() {
        return { id: '149971', title: 'Invoice reconciliation', uats: [{ n: 1, text: 'heading is visible' }] };
      },
      buildStory: buildStoryJson,
      createPullRequest: async () => ({}),
    },
    cli: { async run() { return { code: 0 }; } },
    chat: { post: async () => {} },
    playwright: { run: async () => ({ failedSpecs: [] }) },
    approval: makeApproval(repo),
    healerGuard: { before() { return { code: 0 }; }, after() { return { code: 0 }; } },
    summary: { run() { return { message: '' }; } },
    approversPath: placeholderApprovers,
  });
  const started = await harness.handleIncoming('Run 149971', {
    senderId: 'test-sender-id-1',
    senderEmail: 'approver@example.com',
  });
  assert.equal(started.state.status, 'failed');
});
