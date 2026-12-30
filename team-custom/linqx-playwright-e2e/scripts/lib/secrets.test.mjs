import test from 'node:test';
import assert from 'node:assert/strict';
import { childEnvHasHarnessSecrets, maskSecrets, stripHarnessSecrets } from './secrets.mjs';

test('child env strips the three vaulted secrets', () => {
  const env = {
    PATH: '/usr/bin',
    ADO_READONLY_PAT: 'ado-secret',
    ADO_FULL_ACCESS_PAT: 'full-secret',
    ADO_GIT: 'git-secret',
    E2E_RUNNER_SECRET: 'hmac-secret',
    E2E_RUNNER_GIT_PAT: 'legacy-git-secret',
    E2E_BASE_URL: 'https://ops-qa.fracpro.ai',
  };
  const child = stripHarnessSecrets(env);
  assert.equal(childEnvHasHarnessSecrets(child), false);
  assert.equal(child.E2E_BASE_URL, env.E2E_BASE_URL);
  assert.equal(child.PATH, '/usr/bin');
});

test('maskSecrets never leaves PAT values in logs', () => {
  const env = { ADO_READONLY_PAT: 'ado-secret' };
  assert.equal(maskSecrets('failed ado-secret', env), 'failed ***ADO_READONLY_PAT***');
});
