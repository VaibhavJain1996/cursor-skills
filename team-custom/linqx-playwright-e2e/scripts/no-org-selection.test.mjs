import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pluginRoot } from './lib/test-helpers.mjs';

const FORBIDDEN = [
  /ensurePlaywrightAutomationOrg/,
  /orgReadyPage/,
  /org-switcher/,
  /select\/verify `PlaywrightAutomation`/,
  /re-selects the org/,
  /trySelectOrg/,
];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'docs' || entry.name === 'no-org-selection.test.mjs') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(ts|mjs|md|mdc)$/.test(entry.name)) files.push(full);
  }
  return files;
}

test('plugin templates and skills do not select or switch orgs', () => {
  assert.equal(fs.existsSync(path.join(pluginRoot, 'templates', 'e2e', 'fixtures', 'org.ts')), false);
  const hits = [];
  for (const filePath of walk(pluginRoot)) {
    const text = fs.readFileSync(filePath, 'utf8');
    for (const pattern of FORBIDDEN) {
      if (pattern.test(text)) hits.push(`${path.relative(pluginRoot, filePath)} matches ${pattern}`);
    }
  }
  assert.deepEqual(hits, []);
});
