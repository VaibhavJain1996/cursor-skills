import fs from 'node:fs';
import path from 'node:path';

const SECRET_KEYS = new Set([
  'E2E_RUNNER_SECRET',
  'ADO_READONLY_PAT',
  'ADO_FULL_ACCESS_PAT',
  'ADO_GIT',
  'E2E_RUNNER_GIT_PAT',
  'hmac',
  'sidecarHmac',
  'secret',
]);

export function appendAudit(filePath, event) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const safe = {};
  for (const [key, value] of Object.entries(event)) {
    if (SECRET_KEYS.has(key)) continue;
    safe[key] = value;
  }
  safe.ts = safe.ts ?? new Date().toISOString();
  fs.appendFileSync(filePath, `${JSON.stringify(safe)}\n`, 'utf8');
}
