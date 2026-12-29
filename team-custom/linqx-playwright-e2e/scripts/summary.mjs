#!/usr/bin/env node
import { runSummaryCli } from './lib/summary-flow.mjs';

const result = runSummaryCli(process.argv.slice(2));
if (result.code === 0) {
  if (result.message) process.stdout.write(`${result.message}\n`);
} else {
  process.stderr.write(`${result.message}\n`);
}
process.exit(result.code);
