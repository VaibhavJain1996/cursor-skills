#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.md')) check(full);
  }
}

function check(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  const re = /\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = re.exec(text))) {
    const href = match[1].split('#')[0].trim();
    if (!href || /^(https?:|mailto:)/i.test(href)) continue;
    const target = path.resolve(path.dirname(filePath), href);
    if (!fs.existsSync(target)) errors.push(`${path.relative(root, filePath)} -> missing ${href}`);
  }
}

walk(root);
if (errors.length) {
  process.stderr.write(`${errors.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('markdown links ok\n');
