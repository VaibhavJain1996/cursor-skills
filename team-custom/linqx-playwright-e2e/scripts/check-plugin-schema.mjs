#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plugin = JSON.parse(fs.readFileSync(path.join(root, '.cursor-plugin', 'plugin.json'), 'utf8'));
const errors = [];
for (const key of ['name', 'description', 'version', 'author', 'linqxDependencies']) {
  if (plugin[key] == null) errors.push(`plugin.json missing ${key}`);
}
if (plugin.version !== '0.2.0') errors.push(`expected version 0.2.0, got ${plugin.version}`);
if (!Array.isArray(plugin.linqxDependencies) || plugin.linqxDependencies.length < 4) {
  errors.push('linqxDependencies must list the four required deps');
}
if (plugin.commands) errors.push('plugin.json must not declare commands');
if (fs.existsSync(path.join(root, 'commands'))) errors.push('commands/ must be removed');
if (errors.length) {
  process.stderr.write(`${errors.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('plugin.json schema ok\n');
