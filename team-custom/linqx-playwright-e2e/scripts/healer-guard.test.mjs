import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runHealerCli } from './lib/healer-flow.mjs';
import { makeTempDir, pluginRoot, writeFile } from './lib/test-helpers.mjs';

const fixtures = path.join(pluginRoot, 'scripts', 'fixtures', 'prototype');
const read = (name) => fs.readFileSync(path.join(fixtures, name), 'utf8');

function setupSpec(contents) {
  const root = makeTempDir();
  const e2eRoot = path.join(root, 'e2e');
  const spec = writeFile(path.join(e2eRoot, 'tests', 'heading.spec.ts'), contents);
  return { root, e2eRoot, spec };
}

test('locator fix is allowed', () => {
  const { e2eRoot, spec } = setupSpec(read('baseline.spec.ts'));
  assert.equal(runHealerCli(['before', 'run-1', spec], { e2eRoot }).code, 0);
  fs.writeFileSync(spec, read('locator-fix.spec.ts'));
  const after = runHealerCli(['after', 'run-1', spec], { e2eRoot });
  assert.equal(after.code, 0, after.message);
});

test('matcher edit exits 11 and restores backup', () => {
  const { e2eRoot, spec } = setupSpec(read('baseline.spec.ts'));
  runHealerCli(['before', 'run-1', spec], { e2eRoot });
  fs.writeFileSync(spec, read('matcher-edit.spec.ts'));
  const after = runHealerCli(['after', 'run-1', spec], { e2eRoot });
  assert.equal(after.code, 11);
  assert.equal(fs.readFileSync(spec, 'utf8'), read('baseline.spec.ts'));
});

test('fourth before hits the 3-attempt cap with exit 10', () => {
  const { e2eRoot, spec } = setupSpec(read('baseline.spec.ts'));
  for (let i = 0; i < 3; i += 1) {
    assert.equal(runHealerCli(['before', 'run-1', spec], { e2eRoot }).code, 0);
    assert.equal(runHealerCli(['after', 'run-1', spec], { e2eRoot }).code, 0);
  }
  const capped = runHealerCli(['before', 'run-1', spec], { e2eRoot });
  assert.equal(capped.code, 10);
});

test('@mutating hardcoded literal warning is non-blocking', () => {
  const mutating = read('baseline.spec.ts').replace('@readonly', '@mutating');
  const { e2eRoot, spec } = setupSpec(mutating);
  runHealerCli(['before', 'run-1', spec], { e2eRoot });
  fs.writeFileSync(spec, `${mutating}\nconst well = 'WELL-1042';\n`);
  const after = runHealerCli(['after', 'run-1', spec], { e2eRoot });
  assert.equal(after.code, 0, after.message);
  assert.match(after.message, /hardcoded literals/);
});
