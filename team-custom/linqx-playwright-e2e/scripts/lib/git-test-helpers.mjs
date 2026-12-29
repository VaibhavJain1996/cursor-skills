import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { makeTempDir, writeFile } from './test-helpers.mjs';

export function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

export function initStoryRepo() {
  const root = makeTempDir('e2e-repo-');
  const origin = path.join(root, 'origin.git');
  const repo = path.join(root, 'repo');
  fs.mkdirSync(origin);
  git(origin, ['init', '--bare']);
  fs.mkdirSync(repo);
  git(repo, ['init']);
  git(repo, ['config', 'user.email', 'e2e-runner-bot@example.com']);
  git(repo, ['config', 'user.name', 'E2E Runner Bot']);
  git(repo, ['checkout', '-b', 'playwright_exploration']);
  writeFile(path.join(repo, 'e2e', '.gitignore'), '.runs/\n.auth/\n.env\n');
  writeFile(path.join(repo, 'e2e', 'specs', '.gitkeep'), '');
  writeFile(path.join(repo, 'README.md'), 'fixture\n');
  git(repo, ['add', '.']);
  git(repo, ['commit', '-m', 'init']);
  git(repo, ['remote', 'add', 'origin', origin]);
  git(repo, ['push', '-u', 'origin', 'playwright_exploration']);
  return { root, origin, repo, e2eRoot: path.join(repo, 'e2e') };
}
