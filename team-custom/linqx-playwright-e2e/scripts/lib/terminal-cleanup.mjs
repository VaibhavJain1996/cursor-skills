import fs from 'node:fs';
import path from 'node:path';
import { parsePorcelainZ } from './git-ops.mjs';

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.cpSync(src, dest, { recursive: true });
  } else {
    fs.copyFileSync(src, dest);
  }
  return true;
}

function removePath(target) {
  if (!fs.existsSync(target)) return;
  fs.rmSync(target, { recursive: true, force: true });
}

/**
 * Spec Sec 8.3 terminal cleanup. Never git reset --hard or git clean -fdx.
 */
export function runTerminalCleanup({
  repoRoot,
  e2eRoot,
  runId,
  git,
  storyBranch,
  baseBranch = 'playwright_exploration',
}) {
  const leftovers = path.join(e2eRoot, '.runs', runId, 'leftovers');
  fs.mkdirSync(leftovers, { recursive: true });

  const raw = git.statusPorcelainZ();
  const entries = parsePorcelainZ(raw);
  const tracked = [];
  const untracked = [];

  for (const entry of entries) {
    const abs = path.join(repoRoot, entry.path);
    const dest = path.join(leftovers, entry.path);
    copyIfExists(abs, dest);
    if (entry.untracked) untracked.push(entry.path);
    else tracked.push(entry.path);
    if (entry.orig) tracked.push(entry.orig);
  }

  const patch = git.diffHeadBinary();
  fs.writeFileSync(path.join(leftovers, 'tracked.patch'), patch ?? '', 'utf8');

  if (tracked.length > 0) git.restoreTracked([...new Set(tracked)]);

  for (const rel of untracked) {
    removePath(path.join(repoRoot, rel));
  }

  if (storyBranch && git.branchExists(storyBranch)) {
    const unpushed = git.logUnpushed(storyBranch, `origin/${baseBranch}`);
    if (unpushed) {
      git.bundle(path.join(leftovers, `${storyBranch}.bundle`), storyBranch);
    }
  }

  git.switchBranch(baseBranch);
  if (storyBranch && git.branchExists(storyBranch) && git.currentBranch() !== storyBranch) {
    git.deleteBranch(storyBranch);
  }

  const remaining = git.statusPorcelain();
  if (remaining) {
    const err = new Error(`terminal cleanup left a dirty tree:\n${remaining}`);
    err.remaining = remaining;
    throw err;
  }
  return { leftovers, remaining: '' };
}
