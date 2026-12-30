import fs from 'fs';
import path from 'path';

export function passwordStorePath(): string {
  return path.resolve(__dirname, '../../.auth/e2e-users.json');
}

export function writePasswordStore(filePath: string, records: Record<string, string>): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(records, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  fs.chmodSync(filePath, 0o600);
}

export function readPasswordStore(filePath = passwordStorePath()): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, string>;
}

export function saveUserPassword(userName: string, password: string): void {
  const filePath = passwordStorePath();
  const current = readPasswordStore(filePath);
  current[userName] = password;
  writePasswordStore(filePath, current);
}
