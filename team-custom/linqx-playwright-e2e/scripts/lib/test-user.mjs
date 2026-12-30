import crypto from 'node:crypto';

export const E2E_USER_PREFIX = 'e2e-auto-';
export const E2E_USER_EMAIL_DOMAIN = 'example.com';

function token(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'user';
}

export function e2eUserPrefix(slug) {
  return `${E2E_USER_PREFIX}${token(slug)}`;
}

export function e2eUserEmail({ slug, role, org }) {
  return `${e2eUserPrefix(slug)}-${token(role)}-${token(org)}@${E2E_USER_EMAIL_DOMAIN}`;
}

export function isE2ePrefixedUser(userName) {
  return String(userName ?? '')
    .trim()
    .toLowerCase()
    .startsWith(E2E_USER_PREFIX);
}

function roleMatches(authorities, role) {
  const wanted = token(role);
  return (authorities ?? []).some((item) => token(item).includes(wanted) || wanted.includes(token(item).replace(/^role-/, '')));
}

export function findReusableUser(users, { slug, role, org }) {
  const email = e2eUserEmail({ slug, role, org });
  const prefix = e2eUserPrefix(slug);
  for (const user of users ?? []) {
    const userName = String(user.userName ?? user.email ?? '').trim();
    if (!isE2ePrefixedUser(userName)) continue;
    if (userName.toLowerCase() === email.toLowerCase()) return user;
    const sameOrg = String(user.organization ?? user.organizationName ?? '').trim() === String(org ?? '').trim();
    if (userName.toLowerCase().startsWith(prefix) && sameOrg && roleMatches(user.authorities, role)) {
      return user;
    }
  }
  return null;
}

export function passwordMeetsPolicy(password) {
  const value = String(password ?? '');
  if (value.length < 8 || value.length > 64) return false;
  let met = 0;
  if (/[a-z]/.test(value)) met += 1;
  if (/[A-Z]/.test(value)) met += 1;
  if (/\d/.test(value)) met += 1;
  if (/[^A-Za-z0-9]/.test(value)) met += 1;
  return met >= 3;
}

export function generateStrongPassword() {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%^&+=';
  const all = lower + upper + digits + symbols;
  const pick = (alphabet) => alphabet[crypto.randomInt(alphabet.length)];
  const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < 20) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
