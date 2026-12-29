import fs from 'node:fs';

export const RUNNER_HOST_MARKER = '/etc/e2e-runner-host';
export const RUNNER_APPROVERS_PATH = '/etc/e2e-approvers.json';

/**
 * Runner host if the root-owned marker exists OR E2E_RUNNER_HOST is non-empty.
 * `markerPath` is injectable for tests; production CLI always uses RUNNER_HOST_MARKER.
 */
export function isRunnerHost({
  env = process.env,
  markerPath = RUNNER_HOST_MARKER,
  existsSync = fs.existsSync,
} = {}) {
  if (existsSync(markerPath)) return true;
  const flag = env.E2E_RUNNER_HOST;
  return typeof flag === 'string' && flag.length > 0;
}
