import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function createGitOps({ cwd, env = process.env, execFile = execFileSync, spawn = spawnSync } = {}) {
  function git(args, extra = {}) {
    return execFile('git', args, {
      cwd,
      encoding: 'utf8',
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      ...extra,
    });
  }

  return {
    statusPorcelain({ ignoreUntracked = false } = {}) {
      const args = ignoreUntracked ? ['status', '--porcelain'] : ['status', '--porcelain'];
      return git(args).trim();
    },
    statusPorcelainZ() {
      return git(['status', '--porcelain=v1', '-z']);
    },
    fetch(remote = 'origin', ref) {
      return git(ref ? ['fetch', remote, ref] : ['fetch', remote]);
    },
    revParse(ref) {
      return git(['rev-parse', '--verify', ref]).trim();
    },
    branchExists(name) {
      try {
        git(['rev-parse', '--verify', name]);
        return true;
      } catch {
        return false;
      }
    },
    remoteBranchExists(name, remote = 'origin') {
      try {
        git(['rev-parse', '--verify', `${remote}/${name}`]);
        return true;
      } catch {
        return false;
      }
    },
    createBranch(name, startPoint) {
      git(['switch', '-c', name, startPoint]);
    },
    switchBranch(name) {
      git(['switch', name]);
    },
    deleteBranch(name) {
      git(['branch', '-D', name]);
    },
    currentBranch() {
      return git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    },
    add(paths) {
      git(['add', '--', ...paths]);
    },
    commit(message) {
      git(['commit', '-m', message]);
      return git(['rev-parse', 'HEAD']).trim();
    },
    diffHeadBinary() {
      return git(['diff', 'HEAD', '--binary']);
    },
    restoreTracked(paths) {
      if (!paths.length) return;
      git(['restore', '--source=HEAD', '--staged', '--worktree', '--', ...paths]);
    },
    bundle(outPath, branch) {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      git(['bundle', 'create', outPath, branch]);
    },
    pushStoryBranch(branch, { pat } = {}) {
      const remote = git(['remote', 'get-url', 'origin']).trim();
      const localRemote = !/^https?:/i.test(remote) && !remote.includes('@');
      if (localRemote) {
        git(['push', '-u', 'origin', branch]);
        return;
      }
      if (!pat) throw new Error('E2E_RUNNER_GIT_PAT is required to push');
      const askPass = path.join(cwd, '.git', 'e2e-askpass.sh');
      fs.writeFileSync(
        askPass,
        '#!/bin/sh\ncase "$1" in\n*Username*) echo pat ;;\n*) echo "$E2E_RUNNER_GIT_PAT" ;;\nesac\n',
        { mode: 0o700 },
      );
      const result = spawn('git', ['push', '-u', 'origin', branch], {
        cwd,
        encoding: 'utf8',
        env: {
          ...env,
          E2E_RUNNER_GIT_PAT: pat,
          GIT_ASKPASS: askPass,
          GIT_TERMINAL_PROMPT: '0',
        },
      });
      try {
        fs.unlinkSync(askPass);
      } catch {
        // ignore
      }
      if (result.status !== 0) {
        throw new Error(`git push failed: ${result.stderr || result.stdout}`);
      }
    },
    userEmail() {
      try {
        return git(['config', 'user.email']).trim();
      } catch {
        return '';
      }
    },
    logUnpushed(branch, base = 'origin/playwright_exploration') {
      try {
        return git(['log', '--oneline', `${base}..${branch}`]).trim();
      } catch {
        return git(['log', '--oneline', '-1']).trim();
      }
    },
  };
}

export function parsePorcelainZ(raw) {
  const entries = [];
  const parts = String(raw ?? '').split('\0').filter(Boolean);
  for (let i = 0; i < parts.length; i += 1) {
    const item = parts[i];
    const code = item.slice(0, 2);
    const filePath = item.slice(3);
    const renamed = code.includes('R') || code.includes('C');
    const dest = renamed ? parts[++i] : filePath;
    entries.push({ code, path: dest, orig: renamed ? filePath : null, untracked: code === '??' });
  }
  return entries;
}
