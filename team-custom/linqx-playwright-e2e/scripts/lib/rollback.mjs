import fs from 'node:fs';
import path from 'node:path';

export function backupSpec(specPath, backupPath) {
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.copyFileSync(specPath, backupPath);
}

export function restoreBackup(backupPath, specPath) {
  fs.copyFileSync(backupPath, specPath);
}

export function unifiedDiff(beforeText, afterText, specPath) {
  const before = String(beforeText).split(/\r?\n/);
  const after = String(afterText).split(/\r?\n/);
  const lines = [`--- ${specPath}`, `+++ ${specPath} (healer edit)`];
  const max = Math.max(before.length, after.length);
  for (let i = 0; i < max; i += 1) {
    if (before[i] === after[i]) continue;
    if (before[i] != null) lines.push(`-${before[i]}`);
    if (after[i] != null) lines.push(`+${after[i]}`);
  }
  return lines.join('\n');
}
