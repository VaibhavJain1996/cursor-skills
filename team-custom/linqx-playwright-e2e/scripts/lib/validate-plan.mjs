function stripBackticks(value) {
  return String(value ?? '')
    .trim()
    .replace(/^`+|`+$/g, '')
    .trim();
}

function collectLabeledPaths(markdown, label) {
  const re = new RegExp(`\\*\\*${label}:\\*\\*\\s*(.+)`, 'g');
  const found = [];
  let match;
  while ((match = re.exec(markdown))) {
    found.push(stripBackticks(match[1]));
  }
  return found;
}

export function validatePlan(markdown, { slug } = {}) {
  const errors = [];
  const text = String(markdown ?? '');
  if (!/^### Test data\s*$/m.test(text)) errors.push('missing ### Test data in overview');
  if (!/^### Test users\s*$/m.test(text)) errors.push('missing ### Test users in overview');
  if (!/^### Orgs\s*$/m.test(text)) errors.push('missing ### Orgs in overview');
  if (!/\*\*Org:\*\*/.test(text)) errors.push('missing **Org:** target org');
  if (!/Brainstorm coverage/i.test(text)) errors.push('missing Brainstorm coverage note in overview');
  if (!/\[UAT-\d+\]/.test(text)) errors.push('plan must contain at least one [UAT-n] tag');

  const files = collectLabeledPaths(text, 'File');
  const seeds = collectLabeledPaths(text, 'Seed');
  if (files.length === 0) errors.push('missing **File:** path');
  if (seeds.length === 0) errors.push('missing **Seed:** path');

  for (const filePath of files) {
    if (!filePath.replace(/\\/g, '/').includes('e2e/tests/')) {
      errors.push(`**File:** path must be under e2e/tests/: ${filePath}`);
    }
    if (slug && !filePath.replace(/\\/g, '/').includes(`/${slug}/`) && !filePath.includes(`-${slug}/`) && !filePath.includes(`/${slug}`)) {
      // path form e2e/tests/<id>-<slug>/<scenario>.spec.ts
      if (!filePath.replace(/\\/g, '/').includes(`-${slug}/`)) {
        errors.push(`**File:** path must use state.json slug "${slug}": ${filePath}`);
      }
    }
  }
  for (const seedPath of seeds) {
    const normalized = seedPath.replace(/\\/g, '/');
    if (!normalized.includes('e2e/tests/')) {
      errors.push(`**Seed:** path must be under e2e/tests/: ${seedPath}`);
    }
  }
  return { ok: errors.length === 0, errors, files, seeds };
}
