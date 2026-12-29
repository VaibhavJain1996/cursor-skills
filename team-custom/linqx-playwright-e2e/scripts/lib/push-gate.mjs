/**
 * Isolated handoff push gate. Relax later by changing this module only.
 * Push is accepted only in awaiting_handoff after an allowlisted sender.
 */
export function evaluatePush({ state }) {
  if (!state) return { ok: false, reason: 'no active run' };
  if (state.status !== 'awaiting_handoff') {
    return { ok: false, reason: `Push is only accepted in awaiting_handoff (current status: ${state.status})` };
  }
  return { ok: true };
}

export const PR_TARGET_BRANCH = 'playwright_exploration';

export function assertSafePushTarget(targetBranch) {
  if (targetBranch !== PR_TARGET_BRANCH) {
    throw new Error(`PR target must be ${PR_TARGET_BRANCH}`);
  }
}
