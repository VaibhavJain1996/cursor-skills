import { EXPIRY_CHECK_MS, isExpired } from './run-state.mjs';

export { EXPIRY_CHECK_MS };

export function startExpiryTimer({ getState, onExpired, intervalMs = EXPIRY_CHECK_MS, setIntervalFn = setInterval }) {
  return setIntervalFn(() => {
    const state = getState();
    if (state && isExpired(state)) onExpired(state);
  }, intervalMs);
}

export function checkExpiryOrContinue(state, now = new Date()) {
  if (state && isExpired(state, now)) {
    return { expired: true, reply: `US #${state.storyId} expired` };
  }
  return { expired: false };
}
