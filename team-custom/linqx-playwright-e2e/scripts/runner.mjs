#!/usr/bin/env node
/**
 * E2E Runner harness CLI. VM-only. Secrets come from env and are never argv.
 * Usage:
 *   node scripts/runner.mjs setup-check
 *   node scripts/runner.mjs command "Run 149971" --sender-id <id> --sender-email <email>
 */
import path from 'node:path';
import { parseArgs } from './lib/cli-args.mjs';
import { startExpiryTimer } from './lib/expiry.mjs';
import { checkRunnerSetup } from './lib/setup-checks.mjs';
import { createGitOps } from './lib/git-ops.mjs';
import { createHarness } from './lib/harness.mjs';
import { fetchAdoStory, buildStoryJson, createAdoPullRequest } from './lib/ado-story.mjs';
import { resolveAdoGitPat, resolveAdoReadPat } from './lib/ado-pat.mjs';
import { runCursorCli } from './lib/cursor-cli.mjs';
import { runApprovalCli } from './lib/approval-flow.mjs';
import { runHealerCli } from './lib/healer-flow.mjs';
import { runSummaryCli } from './lib/summary-flow.mjs';
import { checkLinqxDependencies } from './lib/deps-check.mjs';
import { stripHarnessSecrets } from './lib/secrets.mjs';
import { spawnSync } from 'node:child_process';

const repoRoot = process.env.E2E_REPO_ROOT || process.cwd();
const e2eRoot = path.join(repoRoot, 'e2e');
const parsed = parseArgs(process.argv.slice(2));
const verb = parsed._[0];

if (verb === 'setup-check') {
  const git = createGitOps({ cwd: repoRoot });
  const result = checkRunnerSetup({ gitEmail: git.userEmail() });
  if (!result.ok) {
    process.stderr.write(`${result.errors.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write('runner setup ok\n');
  process.exit(0);
}

if (verb !== 'command' || !parsed._[1]) {
  process.stderr.write('usage: runner.mjs setup-check | command "<chat text>" --sender-id <id> --sender-email <email>\n');
  process.exit(2);
}

const git = createGitOps({ cwd: repoRoot, env: stripHarnessSecrets(process.env) });
const harness = createHarness({
  repoRoot,
  e2eRoot,
  env: process.env,
  git,
  ado: {
    fetchStory: (storyId) => fetchAdoStory({ storyId, pat: resolveAdoReadPat(process.env) }),
    buildStory: buildStoryJson,
    createPullRequest: (body) => createAdoPullRequest({ ...body, pat: resolveAdoGitPat(process.env) }),
  },
  cli: { run: (opts) => runCursorCli(opts) },
  chat: {
    async post(message) {
      process.stdout.write(`${message}\n`);
    },
  },
  playwright: {
    async run({ headed, cwd }) {
      const args = ['playwright', 'test'];
      if (!headed) args.push('--headed=false');
      const result = spawnSync('npx', args, {
        cwd,
        encoding: 'utf8',
        env: { ...stripHarnessSecrets(process.env), E2E_HEADLESS: headed ? 'false' : 'true' },
      });
      return { code: result.status, failedSpecs: result.status === 0 ? [] : ['unknown'] };
    },
  },
  approval: {
    validateInput: (inputPath, uats) => runApprovalCli(['validate-input', inputPath, '--uats', uats.join(',')]),
    validate: (specPath) => runApprovalCli(['validate', specPath], { cwd: repoRoot, e2eRoot }),
    check: (specPath) => runApprovalCli(['check', specPath], { env: process.env }),
    approve: (specPath, approvalPath) =>
      runApprovalCli(['approve', specPath, '--runner-approval', approvalPath], {
        env: process.env,
        cwd: repoRoot,
        e2eRoot,
        runnerHost: true,
      }),
  },
  healerGuard: {
    before: (runId, spec) => runHealerCli(['before', runId, spec], { e2eRoot, cwd: repoRoot }),
    after: (runId, spec) => runHealerCli(['after', runId, spec], { e2eRoot, cwd: repoRoot }),
  },
  summary: {
    run: ({ zip }) => runSummaryCli(['--results', path.join(e2eRoot, 'test-results', 'results.json'), '--zip', zip]),
  },
  depsCheck: () => checkLinqxDependencies(),
  approversPath: '/etc/e2e-approvers.json',
});

await harness.startup();
startExpiryTimer({
  getState: () => harness.currentState(),
  onExpired: async () => {
    await harness.expireActive();
  },
});
const result = await harness.handleIncoming(parsed._[1], {
  senderId: parsed.flags['sender-id'],
  senderEmail: parsed.flags['sender-email'],
});
if (result.reply) process.stdout.write(`${result.reply}\n`);
process.exit(0);
