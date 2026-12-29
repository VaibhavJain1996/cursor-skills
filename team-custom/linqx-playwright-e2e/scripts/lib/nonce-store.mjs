import fs from 'node:fs';
import path from 'node:path';

export function nonceStorePath(e2eRoot, runId) {
  return path.join(e2eRoot, '.runs', runId, 'used-nonces');
}

export function readUsedNonces(filePath) {
  if (!fs.existsSync(filePath)) return new Set();
  const text = fs.readFileSync(filePath, 'utf8');
  return new Set(
    text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  );
}

export function isNonceUsed(filePath, nonce) {
  return readUsedNonces(filePath).has(String(nonce));
}

export function recordNonce(filePath, nonce) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, `${nonce}\n`, 'utf8');
}
