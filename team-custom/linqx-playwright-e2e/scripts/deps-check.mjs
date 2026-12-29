#!/usr/bin/env node
import { checkLinqxDependencies } from './lib/deps-check.mjs';

const result = checkLinqxDependencies();
for (const warning of result.warnings) process.stderr.write(`${warning}\n`);
if (!result.ok) {
  process.stderr.write(`${result.errors.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('linqxDependencies ok\n');
