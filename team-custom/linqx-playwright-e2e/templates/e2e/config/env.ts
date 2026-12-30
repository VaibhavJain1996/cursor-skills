import dotenv from 'dotenv';
import path from 'path';
import { DEFAULT_ORG, storageStateFileName } from '../lib/org/slug';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const ALLOWED_BASE_URLS = new Set(['https://ops-qa.fracpro.ai', 'https://ops-uat.fracpro.ai']);

function requireEnv(key: string): string {
  const val = process.env[key]?.trim();
  if (!val) throw new Error(`[e2e/config/env] Missing required env var: ${key}`);
  return val;
}

const baseUrl = requireEnv('E2E_BASE_URL').replace(/\/+$/, '');
if (!ALLOWED_BASE_URLS.has(baseUrl)) {
  throw new Error(`[e2e/config/env] BLOCKED: ${baseUrl} outside allowlist (prod kill switch).`);
}

export function requireCredentials(): { username: string; password: string } {
  return { username: requireEnv('E2E_USERNAME'), password: requireEnv('E2E_PASSWORD') };
}

export function authFileForOrg(orgName: string): string {
  return path.resolve(__dirname, '../.auth', storageStateFileName(orgName));
}

export const E2E_ENV = {
  baseUrl,
  orgName: DEFAULT_ORG,
  isCI: !!process.env.CI,
  headless: process.env.CI ? true : process.env.E2E_HEADLESS === 'true',
  authFile: path.resolve(__dirname, '../.auth/user.json'),
} as const;
