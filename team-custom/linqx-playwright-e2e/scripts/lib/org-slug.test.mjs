import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ORG, orgEnvSlug, storageStateFileName } from './org-slug.mjs';

test('default org is PlaywrightAutomation', () => {
  assert.equal(DEFAULT_ORG, 'PlaywrightAutomation');
});

test('org env slug is uppercase alphanumeric', () => {
  assert.equal(orgEnvSlug('ProFrac'), 'PROFRAC');
  assert.equal(orgEnvSlug('PlaywrightAutomation'), 'PLAYWRIGHTAUTOMATION');
  assert.equal(orgEnvSlug('Pro Frac-West'), 'PROFRACWEST');
  assert.equal(orgEnvSlug('  acme.energy  '), 'ACMEENERGY');
});

test('empty or non-alphanumeric org names produce an empty slug', () => {
  assert.equal(orgEnvSlug(''), '');
  assert.equal(orgEnvSlug('---'), '');
  assert.equal(orgEnvSlug(null), '');
});

test('storageState file names stay under .auth and never include secrets', () => {
  assert.equal(storageStateFileName('PlaywrightAutomation'), 'user.json');
  assert.equal(storageStateFileName('ProFrac'), 'org-PROFRAC.json');
});
