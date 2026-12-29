import fs from 'node:fs';
import path from 'node:path';
import { EXIT_FAIL, EXIT_HEALER_CAP, EXIT_OK, EXIT_UAT_VIOLATION, EXIT_USAGE } from './exit-codes.mjs';
import { findE2eRoot, healerBackupPath, specKeyFromPath } from './paths.mjs';
import {
  MAX_HEALER_ATTEMPTS,
  getSpecState,
  readHealerMeta,
  setSpecState,
  writeHealerMeta,
} from './healer-state.mjs';
import { backupSpec, restoreBackup, unifiedDiff } from './rollback.mjs';
import { analyzeSpec, compareUatSnapshots } from './uat-ast.mjs';
import { newHardcodedLiterals } from './hardcoded-literals.mjs';

function fail(code, message) {
  return { code, message };
}

export function runHealerBefore(runId, specPath, ctx = {}) {
  if (!runId || !specPath) return fail(EXIT_USAGE, 'usage: healer-guard.mjs before <runId> <spec.ts>');
  if (!fs.existsSync(specPath)) return fail(EXIT_USAGE, `spec not found: ${specPath}`);
  const e2eRoot = ctx.e2eRoot ?? findE2eRoot(specPath, ctx.cwd);
  const meta = readHealerMeta(e2eRoot, runId);
  const key = specPath;
  const state = getSpecState(meta, key);
  if (state.attempts >= MAX_HEALER_ATTEMPTS) {
    state.outcome = 'cap_reached';
    setSpecState(meta, key, state);
    writeHealerMeta(e2eRoot, runId, meta);
    return fail(EXIT_HEALER_CAP, '3/3 Healer attempts reached');
  }
  const attempt = state.attempts + 1;
  const backupPath = healerBackupPath(e2eRoot, runId, specKeyFromPath(specPath), attempt);
  backupSpec(specPath, backupPath);
  const source = fs.readFileSync(specPath, 'utf8');
  const analysis = analyzeSpec(source, specPath);
  state.attempts = attempt;
  state.backup = backupPath;
  state.signature = analysis.signatures;
  state.outcome = 'in_progress';
  setSpecState(meta, key, state);
  writeHealerMeta(e2eRoot, runId, meta);
  return { code: EXIT_OK, message: `before ok attempt ${attempt}` };
}

export function runHealerAfter(runId, specPath, ctx = {}) {
  if (!runId || !specPath) return fail(EXIT_USAGE, 'usage: healer-guard.mjs after <runId> <spec.ts>');
  const e2eRoot = ctx.e2eRoot ?? findE2eRoot(specPath, ctx.cwd);
  const meta = readHealerMeta(e2eRoot, runId);
  const state = getSpecState(meta, specPath);
  if (!state.backup || !fs.existsSync(state.backup)) {
    return fail(EXIT_USAGE, 'healer backup missing; run before first');
  }
  if (!fs.existsSync(specPath)) {
    restoreBackup(state.backup, specPath);
    state.outcome = 'uat_reverted';
    setSpecState(meta, specPath, state);
    writeHealerMeta(e2eRoot, runId, meta);
    return fail(EXIT_UAT_VIOLATION, 'spec missing after healer; backup restored');
  }
  const beforeSource = fs.readFileSync(state.backup, 'utf8');
  const afterSource = fs.readFileSync(specPath, 'utf8');
  const comparison = compareUatSnapshots(beforeSource, afterSource, specPath);
  const warnings = newHardcodedLiterals(beforeSource, afterSource);
  if (warnings.length > 0) {
    state.warnings = [...(state.warnings ?? []), ...warnings.map((literal) => `hardcoded literal: ${literal}`)];
  }
  if (!comparison.ok) {
    restoreBackup(state.backup, specPath);
    state.outcome = 'uat_reverted';
    state.diff = unifiedDiff(beforeSource, afterSource, specPath);
    setSpecState(meta, specPath, state);
    writeHealerMeta(e2eRoot, runId, meta);
    return {
      code: EXIT_UAT_VIOLATION,
      message: `${comparison.violations.join('\n')}\n${state.diff}`,
    };
  }
  state.outcome = 'intact';
  state.signature = comparison.after.signatures;
  setSpecState(meta, specPath, state);
  writeHealerMeta(e2eRoot, runId, meta);
  const warningText = warnings.length ? `\nwarning: hardcoded literals in @mutating spec: ${warnings.join(', ')}` : '';
  return { code: EXIT_OK, message: `after ok${warningText}` };
}

export function applyAppBugFixme(specPath, { uat = 'UAT-1', reason = 'seeded app bug', since } = {}) {
  const source = fs.readFileSync(specPath, 'utf8');
  if (/test\.fixme\s*\(/.test(source)) return source;
  const date = since ?? new Date().toISOString().slice(0, 10);
  const fixme = `  test.fixme(true, 'APP BUG [${uat}] [ADO #PENDING] [SINCE ${date}]: ${reason}');\n`;
  const updated = source.replace(
    /(test\([^)]*\)\s*,?\s*async\s*\([^)]*\)\s*=>\s*\{)/,
    `$1\n${fixme}`,
  );
  const next = updated === source ? `${fixme}${source}` : updated;
  fs.writeFileSync(specPath, next, 'utf8');
  return next;
}

export function runHealerCli(argv, ctx = {}) {
  const [verb, runId, specPath] = argv;
  if (verb === 'before') return runHealerBefore(runId, specPath, ctx);
  if (verb === 'after') return runHealerAfter(runId, specPath, ctx);
  return fail(EXIT_USAGE, 'usage: healer-guard.mjs <before|after> <runId> <spec.ts>');
}
