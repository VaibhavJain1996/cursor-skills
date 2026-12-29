import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { compareUatSnapshots } from './uat-ast.mjs';
import { pluginRoot } from './test-helpers.mjs';

const fixtures = path.join(pluginRoot, 'scripts', 'fixtures', 'prototype');
const read = (name) => fs.readFileSync(path.join(fixtures, name), 'utf8');

test('locator fix is allowed', () => {
  const result = compareUatSnapshots(read('baseline.spec.ts'), read('locator-fix.spec.ts'));
  assert.equal(result.ok, true, result.violations.join('; '));
});

test('matcher or expected-value edit is rejected', () => {
  const result = compareUatSnapshots(read('baseline.spec.ts'), read('matcher-edit.spec.ts'));
  assert.equal(result.ok, false);
});

test('tautological target is blocked', () => {
  const after = read('baseline.spec.ts').replace(
    "page.getByRole('heading', { name: 'Invoices' })",
    'true',
  );
  const result = compareUatSnapshots(read('baseline.spec.ts'), after);
  assert.equal(result.ok, false);
});
