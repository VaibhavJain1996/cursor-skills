#!/usr/bin/env node
import { runApprovalCli } from './lib/approval-flow.mjs';

const result = runApprovalCli(process.argv.slice(2));
if (result.code === 0) {
  if (result.message) process.stdout.write(`${result.message}\n`);
} else {
  process.stderr.write(`${result.message}\n`);
}
process.exit(result.code);
