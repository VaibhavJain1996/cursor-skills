export const DEFAULT_ORG = 'PlaywrightAutomation';

export function orgEnvSlug(orgName) {
  return String(orgName ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function storageStateFileName(orgName) {
  const name = String(orgName ?? '').trim() || DEFAULT_ORG;
  if (name === DEFAULT_ORG) return 'user.json';
  const slug = orgEnvSlug(name);
  return slug ? `org-${slug}.json` : 'user.json';
}
