#!/usr/bin/env node
import fs from 'node:fs';
import { EXIT_OK, EXIT_UAT_VIOLATION, EXIT_USAGE } from './lib/exit-codes.mjs';
import { compareUatSnapshots } from './lib/uat-ast.mjs';

const [beforePath, afterPath] = process.argv.slice(2);
if (!beforePath || !afterPath) {
  process.stderr.write('usage: uat-guard.mjs <before.ts> <after.ts>\n');
  process.exit(EXIT_USAGE);
}
if (!fs.existsSync(beforePath) || !fs.existsSync(afterPath)) {
  process.stderr.write('before and after spec files must exist\n');
  process.exit(EXIT_USAGE);
}
const result = compareUatSnapshots(
  fs.readFileSync(beforePath, 'utf8'),
  fs.readFileSync(afterPath, 'utf8'),
  afterPath,
);
if (!result.ok) {
  process.stderr.write(`${result.violations.join('\n')}\n`);
  process.exit(EXIT_UAT_VIOLATION);
}
process.stdout.write('uat guard ok\n');
process.exit(EXIT_OK);
