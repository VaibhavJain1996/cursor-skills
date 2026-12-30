export const E2E_USER_PREFIX = 'e2e-auto-';
export const E2E_USER_EMAIL_DOMAIN = 'example.com';

function token(value: string | null | undefined): string {
  return (
    String(value ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'user'
  );
}

export function e2eUserPrefix(slug: string): string {
  return `${E2E_USER_PREFIX}${token(slug)}`;
}

export function e2eUserEmail(opts: { slug: string; role: string; org: string }): string {
  return `${e2eUserPrefix(opts.slug)}-${token(opts.role)}-${token(opts.org)}@${E2E_USER_EMAIL_DOMAIN}`;
}

export function isE2ePrefixedUser(userName: string | null | undefined): boolean {
  return String(userName ?? '')
    .trim()
    .toLowerCase()
    .startsWith(E2E_USER_PREFIX);
}
