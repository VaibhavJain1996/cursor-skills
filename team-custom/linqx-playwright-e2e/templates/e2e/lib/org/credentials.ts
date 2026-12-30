import { requireCredentials } from '../../config/env';
import { DEFAULT_ORG, orgEnvSlug } from './slug';

export type LoginCredentials = { username: string; password: string; dedicated: boolean };

export function credentialsForOrg(orgName: string): LoginCredentials {
  const slug = orgEnvSlug(orgName);
  if (orgName !== DEFAULT_ORG && slug) {
    const username = process.env[`E2E_USERNAME_${slug}`]?.trim();
    const password = process.env[`E2E_PASSWORD_${slug}`]?.trim();
    if (username && password) return { username, password, dedicated: true };
  }
  const fallback = requireCredentials();
  return { ...fallback, dedicated: false };
}

export function superAdminCredentials(): LoginCredentials {
  return { ...requireCredentials(), dedicated: false };
}
