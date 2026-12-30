export const DEFAULT_ORG = 'PlaywrightAutomation';

export function orgEnvSlug(orgName: string | null | undefined): string {
  return String(orgName ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function storageStateFileName(orgName: string | null | undefined): string {
  const name = String(orgName ?? '').trim() || DEFAULT_ORG;
  if (name === DEFAULT_ORG) return 'user.json';
  const slug = orgEnvSlug(name);
  return slug ? `org-${slug}.json` : 'user.json';
}
