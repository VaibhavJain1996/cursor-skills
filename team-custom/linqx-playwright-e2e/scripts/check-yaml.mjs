#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const yamlPath = path.join(root, 'templates', 'azure-pipelines', 'e2e-playwright.yml');
const text = fs.readFileSync(yamlPath, 'utf8');
const errors = [];
if (!text.includes('cron: "0 23 * * *"')) errors.push('nightly cron must be 0 23 * * * UTC');
if (!text.includes('linqx-e2e-qa-secrets')) errors.push('missing linqx-e2e-qa-secrets variable group');
if (!text.includes('playwright_exploration')) errors.push('pipeline must target playwright_exploration');
if (!text.includes('E2E_BASE_BRANCH')) errors.push('pipeline must document E2E_BASE_BRANCH');
if (!/retention|14/.test(text)) errors.push('pipeline must document 14-day artifact retention');
if (text.includes('\t')) errors.push('YAML must not use tabs');
if (errors.length) {
  process.stderr.write(`${errors.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('yaml lint ok\n');
