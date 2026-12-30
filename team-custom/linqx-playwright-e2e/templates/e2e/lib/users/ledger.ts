import fs from 'fs';
import path from 'path';

export type UserLedgerEntry = {
  userName: string;
  role: string;
  org: string;
  purpose: string;
  reused: boolean;
  createdAt: string;
};

export function ledgerPath(): string {
  return path.resolve(__dirname, '../../test-results/e2e-users-ledger.json');
}

export function appendUserLedger(entry: UserLedgerEntry): void {
  const filePath = ledgerPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const current = fs.existsSync(filePath) ? (JSON.parse(fs.readFileSync(filePath, 'utf8')) as UserLedgerEntry[]) : [];
  current.push(entry);
  fs.writeFileSync(filePath, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
}

export function appendOrgChange(entry: { from: string; to: string; at: string; reason: string }): void {
  const filePath = path.resolve(__dirname, '../../test-results/org-changes.json');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const current = fs.existsSync(filePath) ? (JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown[]) : [];
  current.push(entry);
  fs.writeFileSync(filePath, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
}
