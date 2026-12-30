import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const placeholderApprovers = path.join(pluginRoot, 'scripts', 'fixtures', 'approvers.placeholder.json');

export function makeTempDir(prefix = 'linqx-e2e-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function writeFile(filePath, contents) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, contents, 'utf8');
  return filePath;
}

export const VALID_PLAN = `# Invoice reconciliation

**Org:** PlaywrightAutomation

### Test data
Read-only list in PlaywrightAutomation.

### Test users
None. Super admin session is enough.

### Orgs
PlaywrightAutomation. Switch order: PlaywrightAutomation.

Brainstorm coverage: included happy path; excluded mutating edits.

- [UAT-1] heading is visible
**Org:** PlaywrightAutomation

**Seed:** \`e2e/tests/seed.spec.ts\`
**File:** \`e2e/tests/149971-invoice-reconciliation/heading.spec.ts\`
`;

export const VALID_PLANNER_INPUT = `# Story Context
US 149971

## Acceptance Criteria
[UAT-1] heading is visible
[UAT-2] total is shown

## Brainstormed Scenarios & Edge Cases
Happy path

## Additional Suggested Scenarios (no UAT mapping)
None

## Per-Flow Test Data Notes
Read-only

## Required Output Paths
**Seed:** e2e/tests/seed.spec.ts
`;
