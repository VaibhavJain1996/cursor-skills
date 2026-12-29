import fs from 'node:fs';
import { sha256File } from './plan-hash.mjs';
import { signSidecar, verifySidecarHmac } from './hmac.mjs';
import { sidecarPathForSpec } from './paths.mjs';

export function readSidecar(specPath) {
  const filePath = sidecarPathForSpec(specPath);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function writeSidecar(specPath, sidecar) {
  const filePath = sidecarPathForSpec(specPath);
  fs.writeFileSync(filePath, `${JSON.stringify(sidecar, null, 2)}\n`, 'utf8');
  return filePath;
}

export function buildSidecar({
  approved_by,
  identity_source,
  sha256,
  runnerHost,
  secret,
  storyId,
  approved_at = new Date().toISOString(),
}) {
  const sidecar = {
    status: 'approved',
    approved_by,
    identity_source,
    approved_at,
    sha256,
  };
  if (runnerHost) {
    sidecar.sidecarHmac = signSidecar(secret, {
      storyId,
      sha256,
      approved_by,
      approved_at,
    });
  }
  return sidecar;
}

export function checkSidecar({ specPath, runnerHost, secret, storyId }) {
  if (!fs.existsSync(specPath)) {
    return { ok: false, reason: `spec not found: ${specPath}` };
  }
  const sidecar = readSidecar(specPath);
  if (!sidecar) return { ok: false, reason: 'approval sidecar missing' };
  if (sidecar.status !== 'approved') return { ok: false, reason: 'plan is not approved' };
  const current = sha256File(specPath);
  if (sidecar.sha256 !== current) return { ok: false, reason: 'plan SHA-256 mismatch; approval invalidated' };
  if (runnerHost) {
    if (!secret) return { ok: false, reason: 'runner host: check must be run by the harness' };
    const valid = verifySidecarHmac(
      secret,
      {
        storyId,
        sha256: sidecar.sha256,
        approved_by: sidecar.approved_by,
        approved_at: sidecar.approved_at,
      },
      sidecar.sidecarHmac,
    );
    if (!valid) return { ok: false, reason: 'sidecarHmac invalid or missing' };
  }
  return { ok: true, sidecar };
}
