/**
 * Isolated plan-review gate. Relax later by changing this module only.
 * Approved is accepted only in awaiting_review and only when plan SHA still matches.
 */
export function evaluateApproved({ state, currentPlanSha256 }) {
  if (!state) return { ok: false, reason: 'no active run' };
  if (state.status !== 'awaiting_review') {
    return { ok: false, reason: `Approved is only accepted in awaiting_review (current status: ${state.status})` };
  }
  if (!state.planSha256 || state.planSha256 !== currentPlanSha256) {
    return { ok: false, reason: 'plan SHA-256 drifted since review post', repost: true };
  }
  return { ok: true };
}

export function evaluateChanges({ state }) {
  if (!state) return { ok: false, reason: 'no active run' };
  if (state.status !== 'awaiting_review') {
    return { ok: false, reason: `Changes is only accepted in awaiting_review (current status: ${state.status})` };
  }
  return { ok: true };
}
