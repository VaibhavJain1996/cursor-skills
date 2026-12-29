import fs from 'node:fs';
import path from 'node:path';
import { healerMetaPath } from './paths.mjs';

export const MAX_HEALER_ATTEMPTS = 3;

export function readHealerMeta(e2eRoot, runId) {
  const filePath = healerMetaPath(e2eRoot, runId);
  if (!fs.existsSync(filePath)) return { specs: {} };
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function writeHealerMeta(e2eRoot, runId, meta) {
  const filePath = healerMetaPath(e2eRoot, runId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');
  return filePath;
}

export function getSpecState(meta, specPath) {
  return meta.specs?.[specPath] ?? { attempts: 0, warnings: [] };
}

export function setSpecState(meta, specPath, state) {
  meta.specs = meta.specs ?? {};
  meta.specs[specPath] = state;
  return meta;
}
