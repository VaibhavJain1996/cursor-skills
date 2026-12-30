import fs from 'node:fs';
import path from 'node:path';

export function writePasswordStore(filePath, records) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const payload = `${JSON.stringify(records ?? {}, null, 2)}\n`;
  fs.writeFileSync(filePath, payload, { encoding: 'utf8', mode: 0o600 });
  fs.chmodSync(filePath, 0o600);
}

export function readPasswordStore(filePath) {
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function ledgerWithoutSecrets(entries) {
  return (entries ?? []).map((entry) => ({
    userName: entry.userName,
    role: entry.role,
    org: entry.org,
    purpose: entry.purpose,
    reused: Boolean(entry.reused),
    createdAt: entry.createdAt,
  }));
}
