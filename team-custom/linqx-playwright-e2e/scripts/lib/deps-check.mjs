import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const BRAINSTORMING_MISSING =
  'Required skill superpowers/brainstorming not found; install the superpowers plugin.';

const DEFAULT_SEARCH_ROOTS = [
  path.join(os.homedir(), '.cursor', 'plugins'),
  path.join(os.homedir(), '.cursor', 'plugins', 'cache'),
  '/home/ubuntu/.cursor/plugins',
  '/home/ubuntu/.cursor/plugins/cache',
];

function walkSkillFiles(root, acc, depth = 0) {
  if (depth > 10 || !root || !fs.existsSync(root)) return;
  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) walkSkillFiles(full, acc, depth + 1);
    else if (entry.isFile() && entry.name === 'SKILL.md') acc.push(full);
  }
}

export function findSkillFiles({ searchRoots = DEFAULT_SEARCH_ROOTS } = {}) {
  const found = [];
  for (const root of searchRoots) walkSkillFiles(root, found);
  return found;
}

export function findBrainstormingSkill(opts = {}) {
  return findSkillFiles(opts).find((filePath) => {
    const normalized = filePath.replace(/\\/g, '/');
    return /\/brainstorming\/SKILL\.md$/.test(normalized);
  }) ?? null;
}

export function readSkillVersion(skillPath) {
  if (!skillPath || !fs.existsSync(skillPath)) return null;
  const text = fs.readFileSync(skillPath, 'utf8');
  const match = text.match(/^\s*version:\s*([0-9]+(?:\.[0-9]+){0,2})\s*$/m);
  return match ? match[1] : null;
}

export function findBranchingStrategySkill(opts = {}) {
  return findSkillFiles(opts).find((filePath) => {
    const normalized = filePath.replace(/\\/g, '/');
    return /\/linqx-branching-strategy\/SKILL\.md$/.test(normalized);
  }) ?? null;
}

export function compareSemver(a, b) {
  const left = String(a ?? '0').split('.').map((part) => Number(part) || 0);
  const right = String(b ?? '0').split('.').map((part) => Number(part) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((left[i] ?? 0) > (right[i] ?? 0)) return 1;
    if ((left[i] ?? 0) < (right[i] ?? 0)) return -1;
  }
  return 0;
}

export function checkLinqxDependencies(opts = {}) {
  const errors = [];
  const warnings = [];
  const brainstorming = findBrainstormingSkill(opts);
  if (!brainstorming) errors.push(BRAINSTORMING_MISSING);
  const branching = findBranchingStrategySkill(opts);
  const version = readSkillVersion(branching);
  if (!branching) {
    warnings.push('linqx-branching-strategy skill not found; expected version >= 1.4.0');
  } else if (!version || compareSemver(version, '1.4.0') < 0) {
    warnings.push(`linqx-branching-strategy ${version ?? 'unknown'} is below required >= 1.4.0`);
  }
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    brainstorming,
    branching,
    branchingVersion: version,
  };
}
