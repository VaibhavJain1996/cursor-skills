#!/usr/bin/env node
import { runHealerCli } from './lib/healer-flow.mjs';

const result = runHealerCli(process.argv.slice(2));
if (result.code === 0) {
  if (result.message) process.stdout.write(`${result.message}\n`);
} else {
  process.stderr.write(`${result.message}\n`);
}
process.exit(result.code);
