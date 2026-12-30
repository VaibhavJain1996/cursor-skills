import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { loadApprovers, matchChatSender } from './approvers.mjs';
import { appendAudit } from './audit-log.mjs';
import { buildPlannerInput, appendReviewerChangeRequest } from './adapter.mjs';
import { parseChatCommand, statusReply } from './chat-commands.mjs';
import { checkExpiryOrContinue } from './expiry.mjs';
import { generateRunId, timestampFromRunId } from './run-id.mjs';
import { sha256File, sha256Text } from './plan-hash.mjs';
import { signRunnerApproval } from './hmac.mjs';
import { evaluateApproved, evaluateChanges } from './review-gate.mjs';
import { evaluatePush, PR_TARGET_BRANCH } from './push-gate.mjs';
import { stagePromptS1, stagePromptS2, stagePromptS3, stagePromptS4 } from './stage-prompts.mjs';
import { STAGE_BUDGET_MS } from './cursor-cli.mjs';
import { maskSecrets } from './secrets.mjs';
import { resolveAdoGitPat } from './ado-pat.mjs';
import {
  acquireLock,
  currentHarnessIdentity,
  lockIsHeld,
  ownsLock,
  readLock,
  releaseLock,
  takeoverLock,
} from './active-lock.mjs';
import {
  createInitialState,
  enterPause,
  listRunStates,
  markStageComplete,
  nextStage,
  readState,
  writeState,
} from './run-state.mjs';
import { runTerminalCleanup } from './terminal-cleanup.mjs';
import { sidecarPathForSpec } from './paths.mjs';

function iso(now) {
  return (now instanceof Date ? now : new Date(now)).toISOString();
}

export function createHarness(deps) {
  const {
    repoRoot,
    e2eRoot = path.join(repoRoot, 'e2e'),
    env = process.env,
    git,
    ado,
    cli,
    chat,
    playwright,
    approval,
    healerGuard,
    summary,
    now = () => new Date(),
    identity = currentHarnessIdentity(),
    approversPath,
    authPreflight = async () => ({ ok: true }),
    depsCheck = () => ({ ok: true, errors: [], warnings: [] }),
  } = deps;

  let activeRunId = null;

  function audit(event) {
    appendAudit(path.join(e2eRoot, '.runs', 'audit.jsonl'), event);
  }

  function post(message) {
    return chat.post(maskSecrets(message, env));
  }

  function loadApproverList() {
    return loadApprovers(approversPath);
  }

  function requireAllowlisted(sender) {
    const matched = matchChatSender(loadApproverList(), sender);
    if (!matched) {
      audit({ event: 'unauthorized', senderId: sender.senderId, senderEmail: sender.senderEmail });
      return null;
    }
    return matched;
  }

  function currentState() {
    if (!activeRunId) {
      const lock = readLock(e2eRoot);
      if (lock?.runId) activeRunId = lock.runId;
    }
    return activeRunId ? readState(e2eRoot, activeRunId) : null;
  }

  function save(state) {
    return writeState(e2eRoot, state, now());
  }

  function assertOwnsLock(runId) {
    const lock = readLock(e2eRoot);
    if (!ownsLock(lock, { ...identity, runId })) {
      throw new Error('harness does not own active.lock');
    }
  }

  async function failRun(state, message, { cleanup = true } = {}) {
    const failed = save({ ...state, status: 'failed', currentStage: state.currentStage });
    await post(`US #${failed.storyId} failed: ${message}`);
    if (cleanup) await terminal(failed);
    else {
      try {
        releaseLock(e2eRoot);
      } catch {
        // ignore
      }
    }
    return failed;
  }

  async function terminal(state) {
    if (state.status === 'completed') {
      git.switchBranch(PR_TARGET_BRANCH);
      releaseLock(e2eRoot);
      return state;
    }
    try {
      runTerminalCleanup({
        repoRoot,
        e2eRoot,
        runId: state.runId,
        git,
        storyBranch: state.storyBranch,
        baseBranch: PR_TARGET_BRANCH,
      });
      const cleaned = save({ ...state, cleanupFailed: false });
      releaseLock(e2eRoot);
      await post(`US #${state.storyId} cleanup finished; leftovers in e2e/.runs/${state.runId}/leftovers/`);
      return cleaned;
    } catch (err) {
      const dirty = save({ ...state, cleanupFailed: true });
      await post(`cleanup failed; send Unlock ${state.storyId}. Remaining: ${err.remaining ?? err.message}`);
      return dirty;
    }
  }

  async function expireIfNeeded(state) {
    const check = checkExpiryOrContinue(state, now());
    if (!check.expired) return null;
    const expired = save({ ...state, status: 'expired' });
    await post(`US #${state.storyId} expired`);
    await terminal(expired);
    return check.reply;
  }

  function uniqueBranchName(storyId, slug, runId) {
    const base = `${storyId}-${slug}-e2e`;
    if (!git.branchExists(base) && !git.remoteBranchExists(base)) return base;
    return `${base}-${timestampFromRunId(runId)}`;
  }

  async function runCliStage(state, prompt, timeoutMs) {
    assertOwnsLock(state.runId);
    const result = await cli.run({ prompt, cwd: repoRoot, timeoutMs, env });
    if (result.code !== 0) {
      throw new Error(`stage CLI exited ${result.code}`);
    }
    return result;
  }

  async function runFrom(state, startStage) {
    let current = save({ ...state, status: 'running', currentStage: startStage, interruptedFrom: null });
    const stages = [];
    let stage = startStage;
    while (stage) stages.push(stage), (stage = nextStage(stage));

    try {
      for (const name of stages) {
        current = save({ ...current, currentStage: name, status: 'running' });
        if (name === 'preflight') {
          const deps = depsCheck();
          if (!deps.ok) throw new Error(deps.errors.join('; '));
          const dirty = git.statusPorcelain();
          if (dirty) throw new Error(`dirty working tree:\n${dirty}`);
          git.fetch('origin', PR_TARGET_BRANCH);
          if (!git.remoteBranchExists(PR_TARGET_BRANCH)) {
            throw new Error('base branch playwright_exploration not found on origin');
          }
          const auth = await authPreflight();
          if (!auth.ok) throw new Error(auth.message ?? 'QA/snapshot preflight failed');
          current = save(markStageComplete(current, 'preflight', now()));
        } else if (name === 'context') {
          const fetched = await ado.fetchStory(current.storyId);
          const story = ado.buildStory({
            id: fetched.id,
            title: fetched.title,
            uats: fetched.uats,
            runId: current.runId,
            designDoc: fs.existsSync(path.join(repoRoot, 'docs', 'designs', current.storyId, 'approved.md'))
              ? `docs/designs/${current.storyId}/approved.md`
              : null,
          });
          const storyFile = path.join(e2eRoot, '.runs', current.runId, 'story.json');
          fs.mkdirSync(path.dirname(storyFile), { recursive: true });
          fs.writeFileSync(storyFile, `${JSON.stringify(story, null, 2)}\n`, 'utf8');
          current = save({
            ...markStageComplete(current, 'context', now()),
            slug: story.slug,
            storySha256: story.storySha256,
          });
        } else if (name === 'branch') {
          git.fetch('origin', PR_TARGET_BRANCH);
          const branch = current.storyBranch && git.branchExists(current.storyBranch)
            ? current.storyBranch
            : uniqueBranchName(current.storyId, current.slug, current.runId);
          if (!git.branchExists(branch)) git.createBranch(branch, `origin/${PR_TARGET_BRANCH}`);
          else git.switchBranch(branch);
          current = save({ ...markStageComplete(current, 'branch', now()), storyBranch: branch });
        } else if (name === 'brainstorm' || name === 'adapter') {
          if (name === 'brainstorm') {
            await runCliStage(
              current,
              stagePromptS1({ runId: current.runId, storyId: current.storyId }),
              STAGE_BUDGET_MS.brainstorm,
            );
            const brainstorm = path.join(e2eRoot, '.runs', current.runId, 'brainstorm.md');
            if (!fs.existsSync(brainstorm)) throw new Error('brainstorm.md was not written');
            current = save(markStageComplete(current, 'brainstorm', now()));
          } else {
            const runDir = path.join(e2eRoot, '.runs', current.runId);
            const story = JSON.parse(fs.readFileSync(path.join(runDir, 'story.json'), 'utf8'));
            const brainstormMd = fs.readFileSync(path.join(runDir, 'brainstorm.md'), 'utf8');
            const inputPath = path.join(runDir, 'planner-input.md');
            if (!fs.existsSync(inputPath)) {
              fs.writeFileSync(inputPath, buildPlannerInput({ story, brainstormMd }), 'utf8');
            }
            let check = approval.validateInput(inputPath, story.uats.map((u) => `UAT-${u.n}`));
            if (check.code !== 0) {
              fs.writeFileSync(inputPath, buildPlannerInput({ story, brainstormMd }), 'utf8');
              check = approval.validateInput(inputPath, story.uats.map((u) => `UAT-${u.n}`));
            }
            if (check.code !== 0) throw new Error(`validate-input failed: ${check.message}`);
            current = save(markStageComplete(current, 'adapter', now()));
          }
        } else if (name === 'planner') {
          const runDir = path.join(e2eRoot, '.runs', current.runId);
          const story = JSON.parse(fs.readFileSync(path.join(runDir, 'story.json'), 'utf8'));
          const recomputed = sha256Text(JSON.stringify({ id: story.id, title: story.title, uats: story.uats, slug: story.slug }));
          if (recomputed !== current.storySha256) throw new Error('storySha256 mismatch before Planner');
          const plannerInput = fs.readFileSync(path.join(runDir, 'planner-input.md'), 'utf8');
          const specPath = path.join(repoRoot, story.paths.plan);
          await runCliStage(
            current,
            stagePromptS2({
              runId: current.runId,
              storyId: current.storyId,
              slug: current.slug,
              plannerInput,
            }),
            STAGE_BUDGET_MS.planner,
          );
          let valid = approval.validate(specPath);
          if (valid.code !== 0) {
            await runCliStage(
              current,
              stagePromptS2({
                runId: current.runId,
                storyId: current.storyId,
                slug: current.slug,
                plannerInput,
                validationErrors: valid.message,
              }),
              STAGE_BUDGET_MS.planner,
            );
            valid = approval.validate(specPath);
          }
          if (valid.code !== 0) throw new Error(`plan validate failed: ${valid.message}`);
          current = save({
            ...markStageComplete(current, 'planner', now()),
            planSha256: sha256File(specPath),
          });
        } else if (name === 'review') {
          const specPath = path.join(repoRoot, 'e2e', 'specs', `${current.storyId}-${current.slug}.md`);
          const plan = fs.readFileSync(specPath, 'utf8');
          const planSha256 = sha256File(specPath);
          const body = [
            `US #${current.storyId} plan ready for review`,
            `planSha256: ${planSha256}`,
            `Approved ${current.storyId} / Changes ${current.storyId}: <notes> / Cancel ${current.storyId}`,
            plan.length < 4000 ? plan : `(plan attached: ${specPath})`,
          ].join('\n');
          let posted = false;
          for (let attempt = 1; attempt <= 3; attempt += 1) {
            try {
              await post(body);
              posted = true;
              break;
            } catch {
              // retry
            }
          }
          if (!posted) {
            current = save(enterPause({ ...current, planSha256, reviewPostedAt: iso(now()) }, 'awaiting_review', now()));
            await post(`review chat post failed; remaining in awaiting_review`);
            return current;
          }
          current = save(
            enterPause(
              { ...markStageComplete(current, 'review', now()), planSha256, reviewPostedAt: iso(now()) },
              'awaiting_review',
              now(),
            ),
          );
          return current;
        } else if (name === 'generate') {
          const specPath = path.join(repoRoot, 'e2e', 'specs', `${current.storyId}-${current.slug}.md`);
          const check = approval.check(specPath);
          if (check.code !== 0) throw new Error(`approval check failed: ${check.message}`);
          await runCliStage(
            current,
            stagePromptS3({ runId: current.runId, storyId: current.storyId, slug: current.slug }),
            STAGE_BUDGET_MS.generate,
          );
          current = save(markStageComplete(current, 'generate', now()));
        } else if (name === 'verify_heal') {
          const testsDir = path.join(repoRoot, 'e2e', 'tests', `${current.storyId}-${current.slug}`);
          let headed = await playwright.run({ headed: true, cwd: path.join(repoRoot, 'e2e') });
          const specs = fs.existsSync(testsDir)
            ? fs.readdirSync(testsDir).filter((name) => name.endsWith('.spec.ts')).map((name) => path.join(testsDir, name))
            : [];
          for (const spec of specs) {
            let attempts = 0;
            while (headed.failedSpecs?.includes(spec) && attempts < 3) {
              const before = healerGuard.before(current.runId, spec);
              if (before.code === 10) break;
              await runCliStage(current, stagePromptS4({ runId: current.runId, specPath: spec }), STAGE_BUDGET_MS.healer);
              healerGuard.after(current.runId, spec);
              attempts += 1;
              headed = await playwright.run({ headed: true, cwd: path.join(repoRoot, 'e2e') });
            }
          }
          await playwright.run({ headed: false, cwd: path.join(repoRoot, 'e2e') });
          current = save(markStageComplete(current, 'verify_heal', now()));
        } else if (name === 'report') {
          const zipPath = path.join(e2eRoot, '.runs', current.runId, 'report.zip');
          const report = summary.run({ zip: zipPath, e2eRoot });
          await post(report.message ?? 'summary complete');
          current = save(markStageComplete(current, 'report', now()));
        } else if (name === 'handoff') {
          git.add(['e2e']);
          const sha = git.commit(`AB#${current.storyId} e2e specs for ${current.slug}`);
          current = save(
            enterPause({ ...current, commitSha: sha, currentStage: 'handoff' }, 'awaiting_handoff', now()),
          );
          await post(
            [
              `US #${current.storyId} awaiting handoff`,
              `commit: ${sha}`,
              `Push ${current.storyId} / Cancel ${current.storyId}`,
            ].join('\n'),
          );
          return current;
        }
      }
    } catch (err) {
      const cleanup = Boolean(current.storyBranch) || ['branch', 'brainstorm', 'adapter', 'planner', 'review', 'generate', 'verify_heal', 'report', 'handoff'].includes(current.currentStage);
      return failRun(current, err.message, { cleanup });
    }
    return current;
  }

  async function handleApproved(state, sender) {
    const specPath = path.join(repoRoot, 'e2e', 'specs', `${state.storyId}-${state.slug}.md`);
    const gate = evaluateApproved({ state, currentPlanSha256: sha256File(specPath) });
    if (!gate.ok) {
      if (gate.repost) {
        await post(`plan hash drifted; re-posting current plan for US #${state.storyId}`);
        return state;
      }
      await post(gate.reason);
      return state;
    }
    const issuedAt = iso(now());
    const nonce = crypto.randomBytes(16).toString('hex');
    const payload = {
      storyId: state.storyId,
      specSha256: sha256File(specPath),
      senderId: sender.senderId,
      senderEmail: sender.senderEmail,
      nonce,
      issuedAt,
    };
    payload.hmac = signRunnerApproval(env.E2E_RUNNER_SECRET, payload);
    const approvalPath = path.join(e2eRoot, '.runs', state.runId, 'runner-approval.json');
    fs.writeFileSync(approvalPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    let approved;
    try {
      approved = approval.approve(specPath, approvalPath);
    } finally {
      if (fs.existsSync(approvalPath)) fs.unlinkSync(approvalPath);
    }
    if (approved.code !== 0) {
      await post(`approval failed: ${approved.message}`);
      return state;
    }
    const running = save({ ...state, status: 'running', expiresAt: null });
    return runFrom(running, 'generate');
  }

  async function handleChanges(state, sender, notes) {
    const gate = evaluateChanges({ state });
    if (!gate.ok) {
      await post(gate.reason);
      return state;
    }
    const specPath = path.join(repoRoot, 'e2e', 'specs', `${state.storyId}-${state.slug}.md`);
    const sidecar = sidecarPathForSpec(specPath);
    if (fs.existsSync(sidecar)) fs.unlinkSync(sidecar);
    const inputPath = path.join(e2eRoot, '.runs', state.runId, 'planner-input.md');
    const updated = appendReviewerChangeRequest(fs.readFileSync(inputPath, 'utf8'), {
      sender: sender.senderEmail || sender.senderId,
      notes,
      at: iso(now()),
    });
    fs.writeFileSync(inputPath, updated, 'utf8');
    const next = save({ ...state, changeRequests: (state.changeRequests ?? 0) + 1, status: 'running', expiresAt: null });
    return runFrom({ ...next, lastCompletedStage: 'adapter' }, 'planner');
  }

  async function handlePush(state) {
    const gate = evaluatePush({ state });
    if (!gate.ok) {
      await post(gate.reason);
      return state;
    }
    try {
      git.pushStoryBranch(state.storyBranch, { pat: resolveAdoGitPat(env) });
    } catch (err) {
      return failRun(state, `push failed: ${maskSecrets(err.message, env)}`);
    }
    const specPath = path.join(repoRoot, 'e2e', 'specs', `${state.storyId}-${state.slug}.md`);
    const plan = fs.existsSync(specPath) ? fs.readFileSync(specPath, 'utf8') : '';
    const prBody = {
      sourceBranch: state.storyBranch,
      targetBranch: PR_TARGET_BRANCH,
      title: `AB#${state.storyId} ${state.slug} e2e`,
      description: `${plan}\n\nADO: https://dev.azure.com/Stratagen/FracPro-OPS/_workitems/edit/${state.storyId}`,
    };
    let pr;
    try {
      pr = await ado.createPullRequest(prBody);
    } catch {
      try {
        pr = await ado.createPullRequest(prBody);
      } catch (err) {
        await post(`branch pushed, PR creation failed: ${state.storyBranch}`);
        return failRun(state, maskSecrets(err.message, env));
      }
    }
    const done = save({ ...markStageComplete(state, 'handoff', now()), status: 'completed', prUrl: pr.url ?? pr.pullRequestId });
    await post(`PR: ${done.prUrl}`);
    await terminal(done);
    return done;
  }

  return {
    async startup() {
      const states = listRunStates(e2eRoot);
      const lock = readLock(e2eRoot);
      for (const state of states) {
        const expiredReply = await expireIfNeeded(state);
        if (expiredReply) continue;
        if (lock && lock.runId !== state.runId && (state.status === 'running' || state.status === 'awaiting_review')) {
          await post(`foreign lock for runId ${lock.runId} left alone`);
          continue;
        }
        if (['awaiting_review', 'awaiting_handoff'].includes(state.status) || state.cleanupFailed) {
          takeoverLock(e2eRoot, { ...identity, runId: state.runId, storyId: state.storyId, startedAt: state.startedAt });
          activeRunId = state.runId;
        } else if (state.status === 'running') {
          const interrupted = save({
            ...enterPause(state, 'interrupted', now()),
            interruptedFrom: state.currentStage,
          });
          takeoverLock(e2eRoot, {
            ...identity,
            runId: interrupted.runId,
            storyId: interrupted.storyId,
            startedAt: interrupted.startedAt,
          });
          activeRunId = interrupted.runId;
          await post(`US #${interrupted.storyId} interrupted; send Resume ${interrupted.storyId} or Cancel ${interrupted.storyId}`);
        }
      }
    },

    async handleIncoming(text, sender) {
      const command = parseChatCommand(text);
      if (!command) return { reply: 'unrecognized command' };
      const matched = requireAllowlisted(sender);
      if (!matched) return { reply: 'sender is not allowlisted' };
      audit({ event: 'command', command: command.name, storyId: command.storyId, sender: matched.approved_by });

      let state = currentState();
      if (state) {
        const expiredReply = await expireIfNeeded(state);
        if (expiredReply) return { reply: expiredReply };
        state = currentState();
      }

      if (command.name === 'run') {
        const lock = readLock(e2eRoot);
        if (lock && lockIsHeld(lock)) {
          const held = readState(e2eRoot, lock.runId);
          if (held?.cleanupFailed) return { reply: 'previous run cleanup failed; send Unlock ' + held.storyId };
          return { reply: statusReply(held?.storyId ?? lock.storyId, held?.status ?? 'running') };
        }
        const runId = generateRunId(command.storyId, now());
        const startedAt = iso(now());
        acquireLock(e2eRoot, { ...identity, runId, storyId: command.storyId, startedAt });
        activeRunId = runId;
        const initial = save(createInitialState({ runId, storyId: command.storyId, now: now() }));
        const finished = await runFrom(initial, 'preflight');
        return { reply: `US #${command.storyId} ${finished.status}`, state: finished };
      }

      if (!state || String(state.storyId) !== String(command.storyId)) {
        return { reply: `no active run for US #${command.storyId}` };
      }

      if (command.name === 'approved') return { state: await handleApproved(state, sender) };
      if (command.name === 'changes') return { state: await handleChanges(state, sender, command.notes) };
      if (command.name === 'push') return { state: await handlePush(state) };
      if (command.name === 'cancel') {
        if (!['awaiting_review', 'interrupted', 'awaiting_handoff', 'running'].includes(state.status)) {
          return { reply: statusReply(state.storyId, state.status) };
        }
        const cancelled = save({ ...state, status: 'cancelled' });
        await terminal(cancelled);
        return { reply: `US #${state.storyId} cancelled`, state: cancelled };
      }
      if (command.name === 'resume') {
        if (state.status !== 'interrupted') return { reply: statusReply(state.storyId, state.status) };
        takeoverLock(e2eRoot, { ...identity, runId: state.runId, storyId: state.storyId, startedAt: state.startedAt });
        const resumeAt = nextStage(state.lastCompletedStage) ?? 'preflight';
        const resumed = await runFrom({ ...state, status: 'running', expiresAt: null }, resumeAt);
        return { state: resumed };
      }
      if (command.name === 'unlock') {
        if (!state.cleanupFailed) return { reply: statusReply(state.storyId, state.status) };
        const cleaned = await terminal(state);
        return { state: cleaned, reply: cleaned.cleanupFailed ? 'tree still dirty' : 'unlocked' };
      }
      return { reply: statusReply(state.storyId, state.status) };
    },

    currentState,

    async expireActive() {
      const state = currentState();
      if (!state) return null;
      return expireIfNeeded(state);
    },
  };
}
