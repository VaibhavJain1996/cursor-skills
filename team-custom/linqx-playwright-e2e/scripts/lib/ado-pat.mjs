function trimEnv(env, key) {
  const value = env?.[key];
  return value == null ? '' : String(value).trim();
}

/** Work-item reads default to ADO_FULL_ACCESS_PAT. ADO_READONLY_PAT is an optional override. */
export function resolveAdoReadPat(env = process.env) {
  return trimEnv(env, 'ADO_READONLY_PAT') || trimEnv(env, 'ADO_FULL_ACCESS_PAT');
}

/** Git operations use ADO_GIT. E2E_RUNNER_GIT_PAT remains a fallback for existing runner vaults. */
export function resolveAdoGitPat(env = process.env) {
  return trimEnv(env, 'ADO_GIT') || trimEnv(env, 'E2E_RUNNER_GIT_PAT');
}
