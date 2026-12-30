export const HARNESS_SECRETS = [
  'ADO_READONLY_PAT',
  'ADO_FULL_ACCESS_PAT',
  'ADO_GIT',
  'E2E_RUNNER_SECRET',
  'E2E_RUNNER_GIT_PAT',
];

export function stripHarnessSecrets(env = process.env) {
  const child = { ...env };
  for (const key of HARNESS_SECRETS) delete child[key];
  return child;
}

export function childEnvHasHarnessSecrets(env) {
  return HARNESS_SECRETS.some((key) => env?.[key] != null && String(env[key]).length > 0);
}

export function maskSecrets(text, env = process.env) {
  let out = String(text ?? '');
  for (const key of HARNESS_SECRETS) {
    const value = env?.[key];
    if (value) out = out.split(String(value)).join(`***${key}***`);
  }
  return out;
}
