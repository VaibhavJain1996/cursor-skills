import { spawn } from 'node:child_process';
import { stripHarnessSecrets } from './secrets.mjs';

export const STAGE_BUDGET_MS = {
  brainstorm: 30 * 60 * 1000,
  planner: 30 * 60 * 1000,
  generate: 30 * 60 * 1000,
  healer: 10 * 60 * 1000,
};

export function buildCursorCliCommand({ prompt, env = process.env }) {
  const cli = env.E2E_CURSOR_CLI?.trim() || 'agent';
  return {
    command: 'xvfb-run',
    args: ['-a', cli, '-p', prompt],
  };
}

export function runCursorCli({
  prompt,
  cwd,
  env = process.env,
  timeoutMs = STAGE_BUDGET_MS.planner,
  spawnImpl = spawn,
}) {
  const childEnv = stripHarnessSecrets(env);
  const { command, args } = buildCursorCliCommand({ prompt, env: childEnv });
  return new Promise((resolve) => {
    const child = spawnImpl(command, args, {
      cwd,
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
    }, timeoutMs);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr, env: childEnv });
    });
  });
}
