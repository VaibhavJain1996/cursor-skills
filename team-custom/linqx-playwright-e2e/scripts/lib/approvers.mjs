import fs from 'node:fs';
import path from 'node:path';
import { RUNNER_APPROVERS_PATH } from './runner-host.mjs';

export const DEFAULT_INTERACTIVE_APPROVERS = path.join('e2e', '.approvers.json');

export function resolveApproversPath({ runnerHost, env = process.env, cwd = process.cwd() }) {
  if (runnerHost) return RUNNER_APPROVERS_PATH;
  const fromEnv = env.E2E_APPROVERS_FILE?.trim();
  if (fromEnv) return path.resolve(cwd, fromEnv);
  return path.resolve(cwd, DEFAULT_INTERACTIVE_APPROVERS);
}

export function loadApprovers(filePath) {
  if (!fs.existsSync(filePath)) {
    const err = new Error(`approvers file not found: ${filePath}`);
    err.code = 'ENOENT';
    throw err;
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (cause) {
    const err = new Error(`approvers file is not valid JSON: ${filePath}`);
    err.cause = cause;
    throw err;
  }
  if (!parsed || !Array.isArray(parsed.approvers)) {
    throw new Error('approvers file must contain an "approvers" array');
  }
  return parsed.approvers.map((entry) => ({
    name: typeof entry?.name === 'string' ? entry.name : '',
    ids: Array.isArray(entry?.ids) ? entry.ids.map((id) => String(id).trim()).filter(Boolean) : [],
    emails: Array.isArray(entry?.emails)
      ? entry.emails.map((email) => String(email).trim()).filter(Boolean)
      : [],
  }));
}

export function matchApproverById(approvers, id) {
  if (id == null) return null;
  const needle = String(id).trim();
  if (!needle) return null;
  for (const approver of approvers) {
    if (approver.ids.includes(needle)) return approver;
  }
  return null;
}

export function matchApproverByEmail(approvers, email) {
  if (email == null) return null;
  const needle = String(email).trim().toLowerCase();
  if (!needle) return null;
  for (const approver of approvers) {
    if (approver.emails.some((item) => item.trim().toLowerCase() === needle)) return approver;
  }
  return null;
}

/** Match senderId first, then verified senderEmail. Display names are never matched. */
export function matchChatSender(approvers, { senderId, senderEmail }) {
  const byId = matchApproverById(approvers, senderId);
  if (byId) return { approver: byId, identity_source: 'chat-sender-id', approved_by: String(senderId).trim() };
  const byEmail = matchApproverByEmail(approvers, senderEmail);
  if (byEmail) {
    return {
      approver: byEmail,
      identity_source: 'chat-sender-email',
      approved_by: String(senderEmail).trim(),
    };
  }
  return null;
}
