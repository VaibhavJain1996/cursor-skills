import { DEFAULT_ORG } from './org-slug.mjs';

const ORG_LINE_RE = /(?:\*\*Org:\*\*|Organization:|Org:)\s*`?([A-Za-z][A-Za-z0-9_-]{1,80})`?/gi;

export function extractOrgsFromStory(text) {
  const found = [];
  const seen = new Set();
  const source = String(text ?? '');
  let match;
  const re = new RegExp(ORG_LINE_RE);
  while ((match = re.exec(source))) {
    const name = match[1].trim().replace(/[.,;:]+$/, '');
    if (!name || seen.has(name)) continue;
    seen.add(name);
    found.push(name);
  }
  if (found.length === 0) return [DEFAULT_ORG];
  return found;
}

export function resolveStoryOrg(text) {
  return extractOrgsFromStory(text)[0] ?? DEFAULT_ORG;
}

export function collectPlanOrgs(markdown) {
  return extractOrgsFromStory(markdown);
}

export function switchOrder(orgs) {
  const unique = [];
  const seen = new Set();
  for (const org of orgs ?? []) {
    const name = String(org ?? '').trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    unique.push(name);
  }
  if (unique.length === 0) return [DEFAULT_ORG];
  if (unique[unique.length - 1] !== DEFAULT_ORG) unique.push(DEFAULT_ORG);
  return unique;
}
