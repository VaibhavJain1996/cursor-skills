import fs from 'node:fs';
import { loadApprovers, matchApproverByEmail } from './approvers.mjs';

export function checkRunnerSetup({
  markerPath = '/etc/e2e-runner-host',
  approversPath = '/etc/e2e-approvers.json',
  gitEmail,
  statSync = fs.statSync,
  existsSync = fs.existsSync,
} = {}) {
  const errors = [];
  for (const filePath of [markerPath, approversPath]) {
    if (!existsSync(filePath)) {
      errors.push(`missing ${filePath}`);
      continue;
    }
    try {
      const st = statSync(filePath);
      if ((st.mode & 0o777) !== 0o644) errors.push(`${filePath} must be mode 0644`);
      if (typeof st.uid === 'number' && st.uid !== 0) errors.push(`${filePath} must be owned by root`);
    } catch (err) {
      errors.push(`cannot stat ${filePath}: ${err.message}`);
    }
  }
  if (existsSync(approversPath) && gitEmail) {
    try {
      const approvers = loadApprovers(approversPath);
      if (matchApproverByEmail(approvers, gitEmail)) {
        errors.push('VM git config user.email matches an approver; use a non-approver bot identity');
      }
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (!gitEmail) errors.push('VM git config user.email is unset');
  return { ok: errors.length === 0, errors };
}
