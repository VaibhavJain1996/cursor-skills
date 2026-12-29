import fs from 'node:fs';
import path from 'node:path';

export function sidecarPathForSpec(specPath) {
  return specPath.replace(/\.md$/i, '') + '.approval.json';
}

export function storyIdFromSpecPath(specPath) {
  const base = path.basename(specPath);
  const match = base.match(/^(\d+)/);
  return match ? match[1] : '';
}

export function slugFromSpecPath(specPath) {
  const base = path.basename(specPath, path.extname(specPath));
  const match = base.match(/^\d+-(.+)$/);
  return match ? match[1] : '';
}

export function findE2eRoot(startPath, cwd = process.cwd()) {
  const resolved = path.resolve(cwd, startPath);
  const parts = resolved.split(path.sep);
  const idx = parts.lastIndexOf('e2e');
  if (idx >= 0) return parts.slice(0, idx + 1).join(path.sep) || path.sep;
  const candidates = [path.join(cwd, 'e2e'), path.join(path.dirname(resolved), '..')];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && path.basename(candidate) === 'e2e') return path.resolve(candidate);
  }
  return path.resolve(cwd, 'e2e');
}

export function auditLogPath(e2eRoot) {
  return path.join(e2eRoot, '.runs', 'audit.jsonl');
}

export function healerMetaPath(e2eRoot, runId) {
  return path.join(e2eRoot, '.runs', runId, 'healer-meta.json');
}

export function healerBackupPath(e2eRoot, runId, specKey, attempt) {
  return path.join(e2eRoot, '.runs', runId, 'backup', `${specKey}.attempt-${attempt}.ts`);
}

export function specKeyFromPath(specPath) {
  return specPath.replace(/\\/g, '/').replace(/[^A-Za-z0-9._-]+/g, '_');
}

export function findStateJson(e2eRoot, storyId) {
  const runsDir = path.join(e2eRoot, '.runs');
  if (!fs.existsSync(runsDir)) return null;
  const entries = fs.readdirSync(runsDir, { withFileTypes: true });
  const matches = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const statePath = path.join(runsDir, entry.name, 'state.json');
    if (!fs.existsSync(statePath)) continue;
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      if (!storyId || String(state.storyId) === String(storyId)) matches.push(state);
    } catch {
      // ignore malformed state files during lookup
    }
  }
  return matches.length === 1 ? matches[0] : matches[0] ?? null;
}

export function inferRunIdFromApprovalPath(approvalPath) {
  const normalized = approvalPath.replace(/\\/g, '/');
  const match = normalized.match(/\/\.runs\/([^/]+)\//);
  return match ? match[1] : '';
}
