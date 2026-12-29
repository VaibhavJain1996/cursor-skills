import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function loadTypescript() {
  const candidates = [
    path.join(pluginRoot, 'node_modules', 'typescript'),
    path.join(pluginRoot, 'templates', 'e2e', 'node_modules', 'typescript'),
    'typescript',
  ];
  const errors = [];
  for (const candidate of candidates) {
    try {
      if (candidate !== 'typescript' && !fs.existsSync(candidate) && !fs.existsSync(`${candidate}.js`)) {
        continue;
      }
      return require(candidate);
    } catch (err) {
      errors.push(`${candidate}: ${err.message}`);
    }
  }
  throw new Error(`typescript@5.x is required for the UAT AST guard. Tried: ${errors.join('; ') || candidates.join(', ')}`);
}
