import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { buildCursorCliCommand, runCursorCli } from './cursor-cli.mjs';
import { childEnvHasHarnessSecrets } from './secrets.mjs';

test('Cursor CLI is invoked headless under xvfb-run -a', () => {
  const cmd = buildCursorCliCommand({ prompt: 'S1', env: { E2E_CURSOR_CLI: 'agent' } });
  assert.equal(cmd.command, 'xvfb-run');
  assert.deepEqual(cmd.args.slice(0, 3), ['-a', 'agent', '-p']);
});

test('CLI child env strips vaulted secrets', async () => {
  const child = new EventEmitter();
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.kill = () => {};
  const resultPromise = runCursorCli({
    prompt: 'S1',
    cwd: process.cwd(),
    env: {
      PATH: process.env.PATH,
      ADO_READONLY_PAT: 'ado',
      ADO_FULL_ACCESS_PAT: 'full',
      ADO_GIT: 'git',
      E2E_RUNNER_SECRET: 'hmac',
      E2E_RUNNER_GIT_PAT: 'legacy-git',
    },
    spawnImpl: (_cmd, _args, opts) => {
      assert.equal(childEnvHasHarnessSecrets(opts.env), false);
      queueMicrotask(() => child.emit('close', 0));
      return child;
    },
  });
  const result = await resultPromise;
  assert.equal(result.code, 0);
});
