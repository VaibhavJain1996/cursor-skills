import fs from 'node:fs';
import path from 'node:path';
import { EXIT_FAIL, EXIT_OK, EXIT_USAGE } from './exit-codes.mjs';
import { parseArgs, runnerFlagsRejected } from './cli-args.mjs';
import { isRunnerHost } from './runner-host.mjs';
import { loadApprovers, matchApproverByEmail, matchChatSender, resolveApproversPath } from './approvers.mjs';
import { emailsEqual, readGitEmail } from './identity.mjs';
import { sha256File } from './plan-hash.mjs';
import { isIssuedAtFresh, verifyRunnerApproval } from './hmac.mjs';
import { isNonceUsed, nonceStorePath, recordNonce } from './nonce-store.mjs';
import { appendAudit } from './audit-log.mjs';
import { buildSidecar, checkSidecar, writeSidecar } from './sidecar.mjs';
import {
  auditLogPath,
  findE2eRoot,
  findStateJson,
  inferRunIdFromApprovalPath,
  storyIdFromSpecPath,
} from './paths.mjs';
import { validatePlannerInput } from './validate-input.mjs';
import { validatePlan } from './validate-plan.mjs';

function fail(code, message) {
  return { code, message };
}

function loadApproversOrFail(opts) {
  const filePath = opts.approversPath ?? resolveApproversPath(opts);
  try {
    return { approvers: loadApprovers(filePath), filePath };
  } catch (err) {
    return { error: fail(EXIT_FAIL, err.message) };
  }
}

export function runValidateInput(argv, io = {}) {
  const parsed = parseArgs(argv);
  const inputPath = parsed._[0];
  const uats = String(parsed.flags.uats ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (!inputPath || uats.length === 0) {
    return fail(EXIT_USAGE, 'usage: approval.mjs validate-input <planner-input.md> --uats UAT-1,UAT-2,...');
  }
  if (!fs.existsSync(inputPath)) return fail(EXIT_USAGE, `file not found: ${inputPath}`);
  const result = validatePlannerInput(fs.readFileSync(inputPath, 'utf8'), uats);
  if (!result.ok) return fail(EXIT_FAIL, result.errors.join('\n'));
  return { code: EXIT_OK, message: 'validate-input ok' };
}

export function runValidate(argv, ctx = {}) {
  const parsed = parseArgs(argv);
  const specPath = parsed._[0];
  if (!specPath) return fail(EXIT_USAGE, 'usage: approval.mjs validate <spec.md>');
  if (!fs.existsSync(specPath)) return fail(EXIT_USAGE, `file not found: ${specPath}`);
  const e2eRoot = ctx.e2eRoot ?? findE2eRoot(specPath, ctx.cwd);
  const storyId = storyIdFromSpecPath(specPath);
  const state = findStateJson(e2eRoot, storyId);
  const result = validatePlan(fs.readFileSync(specPath, 'utf8'), { slug: state?.slug });
  if (state?.slug) {
    const specBase = path.basename(specPath);
    if (!specBase.includes(`-${state.slug}.`)) {
      result.errors.push(`plan path must use state.json slug "${state.slug}"`);
      result.ok = false;
    }
  }
  if (!result.ok) return fail(EXIT_FAIL, result.errors.join('\n'));
  return { code: EXIT_OK, message: 'validate ok' };
}

function readRunnerApproval(filePath) {
  if (!fs.existsSync(filePath)) {
    const err = new Error(`runner approval not found: ${filePath}`);
    err.usage = true;
    throw err;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function runApprove(argv, ctx = {}) {
  const parsed = parseArgs(argv);
  const rejected = runnerFlagsRejected(parsed.flags);
  if (rejected.length > 0) {
    return fail(EXIT_USAGE, `rejected flag(s): --${rejected.join(', --')}`);
  }
  const specPath = parsed._[0];
  if (!specPath) return fail(EXIT_USAGE, 'usage: approval.mjs approve <spec.md> [--by <id>] [--runner-approval <path>]');
  if (!fs.existsSync(specPath)) return fail(EXIT_USAGE, `file not found: ${specPath}`);

  const env = ctx.env ?? process.env;
  const cwd = ctx.cwd ?? process.cwd();
  const runnerHost = ctx.runnerHost ?? isRunnerHost({ env, markerPath: ctx.markerPath });
  const e2eRoot = ctx.e2eRoot ?? findE2eRoot(specPath, cwd);
  const storyId = storyIdFromSpecPath(specPath);
  const specSha256 = sha256File(specPath);
  const runnerApprovalPath = parsed.flags['runner-approval'];
  if (runnerHost && !runnerApprovalPath) {
    return fail(EXIT_FAIL, 'runner host: approval requires a signed runner approval');
  }

  const loaded = loadApproversOrFail({
    runnerHost,
    env,
    cwd,
    approversPath: runnerHost ? ctx.runnerApproversPath : ctx.approversPath,
  });
  if (loaded.error) return loaded.error;

  let approved_by;
  let identity_source;

  if (runnerApprovalPath) {
    const secret = env.E2E_RUNNER_SECRET;
    if (!secret) return fail(EXIT_FAIL, 'E2E_RUNNER_SECRET is required for runner approval');
    let payload;
    try {
      payload = readRunnerApproval(runnerApprovalPath);
    } catch (err) {
      return fail(err.usage ? EXIT_USAGE : EXIT_FAIL, err.message);
    }
    const fields = {
      storyId: payload.storyId,
      specSha256: payload.specSha256,
      senderId: payload.senderId,
      senderEmail: payload.senderEmail,
      nonce: payload.nonce,
      issuedAt: payload.issuedAt,
    };
    if (!verifyRunnerApproval(secret, fields, payload.hmac)) {
      return fail(EXIT_FAIL, 'runner approval HMAC invalid');
    }
    if (String(payload.storyId) !== String(storyId)) {
      return fail(EXIT_FAIL, 'runner approval storyId mismatch');
    }
    if (payload.specSha256 !== specSha256) {
      return fail(EXIT_FAIL, 'runner approval specSha256 mismatch');
    }
    if (!isIssuedAtFresh(payload.issuedAt, ctx.nowMs ?? Date.now())) {
      return fail(EXIT_FAIL, 'runner approval expired');
    }
    const runId = inferRunIdFromApprovalPath(runnerApprovalPath) || payload.runId || 'unknown';
    const nonces = nonceStorePath(e2eRoot, runId);
    if (!payload.nonce || isNonceUsed(nonces, payload.nonce)) {
      return fail(EXIT_FAIL, 'runner approval nonce reused or missing');
    }
    recordNonce(nonces, payload.nonce);
    const matched = matchChatSender(loaded.approvers, {
      senderId: payload.senderId,
      senderEmail: payload.senderEmail,
    });
    if (!matched) return fail(EXIT_FAIL, 'runner approval sender is not allowlisted');
    approved_by = matched.approved_by;
    identity_source = matched.identity_source;
  } else {
    const gitEmail = readGitEmail({ cwd, gitEmail: ctx.gitEmail });
    if (!gitEmail) return fail(EXIT_FAIL, 'git config user.email is unset');
    const matched = matchApproverByEmail(loaded.approvers, gitEmail);
    if (!matched) return fail(EXIT_FAIL, 'git email is not allowlisted');
    if (parsed.flags.by != null && parsed.flags.by !== true) {
      const by = String(parsed.flags.by).trim();
      const byMatch =
        matchApproverByEmail(loaded.approvers, by) ||
        loaded.approvers.find((entry) => entry.ids.includes(by));
      if (!byMatch || (!emailsEqual(by, gitEmail) && !matched.ids.includes(by))) {
        return fail(EXIT_FAIL, '--by does not match git config user.email');
      }
    }
    approved_by = gitEmail;
    identity_source = 'git-email';
  }

  const sidecar = buildSidecar({
    approved_by,
    identity_source,
    sha256: specSha256,
    runnerHost,
    secret: env.E2E_RUNNER_SECRET,
    storyId,
    approved_at: ctx.approvedAt,
  });
  if (runnerHost && !env.E2E_RUNNER_SECRET) {
    return fail(EXIT_FAIL, 'E2E_RUNNER_SECRET is required to sign sidecarHmac on a runner host');
  }
  writeSidecar(specPath, sidecar);
  appendAudit(auditLogPath(e2eRoot), {
    event: 'approve',
    spec: specPath,
    approved_by,
    identity_source,
    sha256: specSha256,
  });
  return { code: EXIT_OK, message: 'approved' };
}

export function runCheck(argv, ctx = {}) {
  const parsed = parseArgs(argv);
  const specPath = parsed._[0];
  if (!specPath) return fail(EXIT_USAGE, 'usage: approval.mjs check <spec.md>');
  const env = ctx.env ?? process.env;
  const runnerHost = ctx.runnerHost ?? isRunnerHost({ env, markerPath: ctx.markerPath });
  if (runnerHost && !env.E2E_RUNNER_SECRET) {
    return fail(EXIT_FAIL, 'runner host: check must be run by the harness');
  }
  const result = checkSidecar({
    specPath,
    runnerHost,
    secret: env.E2E_RUNNER_SECRET,
    storyId: storyIdFromSpecPath(specPath),
  });
  if (!result.ok) return fail(EXIT_FAIL, result.reason);
  return { code: EXIT_OK, message: 'check ok' };
}

export function runApprovalCli(argv, ctx = {}) {
  const verb = argv[0];
  const rest = argv.slice(1);
  if (verb === 'validate-input') return runValidateInput(rest, ctx);
  if (verb === 'validate') return runValidate(rest, ctx);
  if (verb === 'approve') return runApprove(rest, ctx);
  if (verb === 'check') return runCheck(rest, ctx);
  return fail(EXIT_USAGE, 'usage: approval.mjs <validate-input|validate|approve|check> ...');
}
