#!/usr/bin/env node
/**
 * Sec 5.2 reference-prototype verification.
 * Seeded cases: allowed locator fix, rejected matcher/expected-value edit,
 * seeded app bug leading to test.fixme() after the 3-attempt cap.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareUatSnapshots } from './lib/uat-ast.mjs';
import { applyAppBugFixme, runHealerAfter, runHealerBefore } from './lib/healer-flow.mjs';
import { EXIT_HEALER_CAP, EXIT_OK, EXIT_UAT_VIOLATION } from './lib/exit-codes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, 'fixtures', 'prototype');

function read(name) {
  return fs.readFileSync(path.join(fixtures, name), 'utf8');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const locator = compareUatSnapshots(read('baseline.spec.ts'), read('locator-fix.spec.ts'), 'locator-fix.spec.ts');
assert(locator.ok, `locator fix should be allowed: ${locator.violations.join('; ')}`);

const matcher = compareUatSnapshots(read('baseline.spec.ts'), read('matcher-edit.spec.ts'), 'matcher-edit.spec.ts');
assert(!matcher.ok, 'matcher/expected-value edit should be rejected');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-proto-'));
const e2eRoot = path.join(tmp, 'e2e');
const specDir = path.join(e2eRoot, 'tests');
fs.mkdirSync(specDir, { recursive: true });
const specPath = path.join(specDir, 'app-bug.spec.ts');
fs.writeFileSync(specPath, read('app-bug.spec.ts'));

for (let attempt = 1; attempt <= 3; attempt += 1) {
  const before = runHealerBefore('proto-run', specPath, { e2eRoot, cwd: tmp });
  assert(before.code === EXIT_OK, `attempt ${attempt} before failed: ${before.message}`);
  const after = runHealerAfter('proto-run', specPath, { e2eRoot, cwd: tmp });
  assert(after.code === EXIT_OK, `attempt ${attempt} after failed: ${after.message}`);
}
const capped = runHealerBefore('proto-run', specPath, { e2eRoot, cwd: tmp });
assert(capped.code === EXIT_HEALER_CAP, `expected cap exit 10, got ${capped.code}`);
applyAppBugFixme(specPath, { uat: 'UAT-1', reason: 'seeded app bug: heading mismatch', since: '2026-12-29' });
const fixed = fs.readFileSync(specPath, 'utf8');
assert(
  /test\.fixme\(true, 'APP BUG \[UAT-1\] \[ADO #PENDING\] \[SINCE 2026-12-29\]: seeded app bug: heading mismatch'\)/.test(
    fixed,
  ),
  'seeded app bug was not marked test.fixme()',
);

const revertDir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-proto-revert-'));
const revertRoot = path.join(revertDir, 'e2e');
fs.mkdirSync(path.join(revertRoot, 'tests'), { recursive: true });
const revertSpec = path.join(revertRoot, 'tests', 'matcher.spec.ts');
fs.writeFileSync(revertSpec, read('baseline.spec.ts'));
assert(runHealerBefore('revert-run', revertSpec, { e2eRoot: revertRoot, cwd: revertDir }).code === EXIT_OK, 'revert before');
fs.writeFileSync(revertSpec, read('matcher-edit.spec.ts'));
const reverted = runHealerAfter('revert-run', revertSpec, { e2eRoot: revertRoot, cwd: revertDir });
assert(reverted.code === EXIT_UAT_VIOLATION, `expected exit 11, got ${reverted.code}`);
assert(fs.readFileSync(revertSpec, 'utf8') === read('baseline.spec.ts'), 'backup was not restored');

process.stdout.write('prototype check ok: locator fix allowed, matcher edit reverted (11), app bug marked test.fixme() after cap\n');
