import { execFileSync } from 'node:child_process';

export function readGitEmail({ cwd = process.cwd(), gitEmail } = {}) {
  if (typeof gitEmail === 'string') return gitEmail.trim();
  try {
    const out = execFileSync('git', ['config', 'user.email'], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return out.trim();
  } catch {
    return '';
  }
}

export function emailsEqual(a, b) {
  return String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
}
