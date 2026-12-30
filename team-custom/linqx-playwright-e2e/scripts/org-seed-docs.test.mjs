import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pluginRoot } from './lib/test-helpers.mjs';

const FORBIDDEN_NO_ORG = [
  /do not pick or switch orgs/i,
  /does not pick or switch orgs/i,
  /Owner decision Dec 29, 2026: no org selection/,
];

const FORBIDDEN_INVITE = [
  /email invite/i,
  /invite-based/i,
  /wait for (the )?invite/i,
];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.endsWith('.test.mjs')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(ts|mjs|md|mdc)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test('org seed helpers and selectors live in the e2e templates', () => {
  const required = [
    'templates/e2e/lib/org/slug.ts',
    'templates/e2e/lib/org/parse.ts',
    'templates/e2e/lib/org/retry.ts',
    'templates/e2e/lib/org/selectors.ts',
    'templates/e2e/lib/org/detect.ts',
    'templates/e2e/lib/org/switch.ts',
    'templates/e2e/lib/org/verify.ts',
    'templates/e2e/lib/org/credentials.ts',
    'templates/e2e/lib/org/ensure.ts',
    'templates/e2e/lib/users/prefix.ts',
    'templates/e2e/lib/users/password.ts',
    'templates/e2e/lib/users/store.ts',
    'templates/e2e/lib/users/ledger.ts',
    'templates/e2e/lib/users/ensure-user.ts',
    'templates/e2e/fixtures/org.ts',
    'templates/e2e/global-teardown.ts',
  ];
  for (const rel of required) {
    assert.equal(fs.existsSync(path.join(pluginRoot, rel)), true, `missing ${rel}`);
  }
});

test('docs and skills no longer claim orgs are never selected', () => {
  const hits = [];
  for (const filePath of walk(pluginRoot)) {
    const text = fs.readFileSync(filePath, 'utf8');
    for (const pattern of FORBIDDEN_NO_ORG) {
      if (pattern.test(text)) hits.push(`${path.relative(pluginRoot, filePath)} matches ${pattern}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('docs do not describe an invite-based login path for created users', () => {
  const hits = [];
  for (const filePath of walk(pluginRoot)) {
    const text = fs.readFileSync(filePath, 'utf8');
    for (const pattern of FORBIDDEN_INVITE) {
      if (pattern.test(text)) hits.push(`${path.relative(pluginRoot, filePath)} matches ${pattern}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('guardrails allow e2e-prefixed users and the super admin org field only', () => {
  const skill = fs.readFileSync(path.join(pluginRoot, 'skills', 'e2e-guardrails', 'SKILL.md'), 'utf8');
  const preamble = fs.readFileSync(path.join(pluginRoot, 'scripts', 'lib', 'guardrails.mjs'), 'utf8');
  for (const text of [skill, preamble]) {
    assert.match(text, /e2e-auto-/);
    assert.match(text, /super admin/i);
    assert.match(text, /never edit, deactivate, or delete other users/i);
  }
});

test('Admin Users selectors stay in one module and are marked for live confirmation', () => {
  const selectors = fs.readFileSync(path.join(pluginRoot, 'templates/e2e/lib/org/selectors.ts'), 'utf8');
  assert.match(selectors, /app-common-searchbox input\.search-input/);
  assert.match(selectors, /formControlName="organizationId"/);
  assert.match(selectors, /\.xops-dropdown-display/);
  assert.match(selectors, /\.xops-dropdown-option/);
  assert.match(selectors, /\.xops-dropdown-option-name/);
  assert.match(selectors, /formControlName="password"/);
  assert.match(selectors, /Planner and Healer confirmation/);
  assert.match(selectors, /\/api\/auth\/auth\/user/);
});
