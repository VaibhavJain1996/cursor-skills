import crypto from 'node:crypto';

const PIPE = '|';

export function joinHmacParts(parts) {
  return parts.map((part) => (part == null ? '' : String(part))).join(PIPE);
}

export function hmacSha256Hex(secret, payload) {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

export function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

/** HMAC-SHA256(E2E_RUNNER_SECRET, storyId | specSha256 | senderId | senderEmail | nonce | issuedAt) */
export function runnerApprovalPayload({ storyId, specSha256, senderId, senderEmail, nonce, issuedAt }) {
  return joinHmacParts([storyId, specSha256, senderId, senderEmail ?? '', nonce, issuedAt]);
}

export function signRunnerApproval(secret, fields) {
  return hmacSha256Hex(secret, runnerApprovalPayload(fields));
}

export function verifyRunnerApproval(secret, fields, hmac) {
  return timingSafeEqualHex(signRunnerApproval(secret, fields), hmac);
}

/** HMAC-SHA256(E2E_RUNNER_SECRET, storyId | sha256 | approved_by | approved_at) */
export function sidecarHmacPayload({ storyId, sha256, approved_by, approved_at }) {
  return joinHmacParts([storyId, sha256, approved_by, approved_at]);
}

export function signSidecar(secret, fields) {
  return hmacSha256Hex(secret, sidecarHmacPayload(fields));
}

export function verifySidecarHmac(secret, fields, hmac) {
  return timingSafeEqualHex(signSidecar(secret, fields), hmac);
}

export const RUNNER_APPROVAL_TTL_MS = 10 * 60 * 1000;

export function isIssuedAtFresh(issuedAt, nowMs = Date.now()) {
  const issuedMs = Date.parse(issuedAt);
  if (!Number.isFinite(issuedMs)) return false;
  const age = nowMs - issuedMs;
  return age >= 0 && age < RUNNER_APPROVAL_TTL_MS;
}
