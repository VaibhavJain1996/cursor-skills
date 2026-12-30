import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCurrentOrg, parseLocalStorageUser } from './org-parse.mjs';

test('parses GET /api/auth/auth/user organization fields', () => {
  const parsed = parseCurrentOrg({
    organizationId: 'org-1',
    organization: 'PlaywrightAutomation',
    organizationName: 'PlaywrightAutomation',
    organizationType: 'OPERATOR',
  });
  assert.deepEqual(parsed, {
    organizationId: 'org-1',
    name: 'PlaywrightAutomation',
    organizationType: 'OPERATOR',
    source: 'api',
  });
});

test('prefers organizationName when organization is missing', () => {
  const parsed = parseCurrentOrg({
    organizationId: 'org-2',
    organizationName: 'ProFrac',
    organizationType: 'OPERATOR',
  });
  assert.equal(parsed.name, 'ProFrac');
});

test('falls back to organization when organizationName is absent', () => {
  const parsed = parseCurrentOrg({
    organizationId: 'org-3',
    organization: 'Carbo',
  });
  assert.equal(parsed.name, 'Carbo');
});

test('rejects payloads that do not identify an org', () => {
  assert.equal(parseCurrentOrg({}), null);
  assert.equal(parseCurrentOrg(null), null);
  assert.equal(parseCurrentOrg('PlaywrightAutomation'), null);
});

test('parses localStorage user JSON as a fallback', () => {
  const parsed = parseLocalStorageUser(
    JSON.stringify({
      organizationId: 'org-1',
      organization: 'PlaywrightAutomation',
      organizationName: 'PlaywrightAutomation',
      organizationType: 'OPERATOR',
    }),
  );
  assert.equal(parsed.name, 'PlaywrightAutomation');
  assert.equal(parsed.source, 'localStorage');
});

test('invalid localStorage user JSON returns null', () => {
  assert.equal(parseLocalStorageUser('not-json'), null);
  assert.equal(parseLocalStorageUser(''), null);
  assert.equal(parseLocalStorageUser(null), null);
});
