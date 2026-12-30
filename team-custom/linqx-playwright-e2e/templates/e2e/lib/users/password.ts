import crypto from 'crypto';

export function passwordMeetsPolicy(password: string): boolean {
  if (password.length < 8 || password.length > 64) return false;
  let met = 0;
  if (/[a-z]/.test(password)) met += 1;
  if (/[A-Z]/.test(password)) met += 1;
  if (/\d/.test(password)) met += 1;
  if (/[^A-Za-z0-9]/.test(password)) met += 1;
  return met >= 3;
}

export function generateStrongPassword(): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%^&+=';
  const all = lower + upper + digits + symbols;
  const pick = (alphabet: string) => alphabet[crypto.randomInt(alphabet.length)];
  const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < 20) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
