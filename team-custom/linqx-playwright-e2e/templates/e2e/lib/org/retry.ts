export const ORG_VERIFY_TIMEOUT_MS = 90_000;
export const ORG_VERIFY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000, 15_000, 15_000, 15_000];

export function verifyOrgMatch(actual: string | null | undefined, expected: string | null | undefined): boolean {
  return String(actual ?? '').trim() === String(expected ?? '').trim();
}

export async function retryUntil<T>(
  fn: (attempt: number) => Promise<T>,
  options: {
    timeoutMs?: number;
    delaysMs?: number[];
    sleep?: (ms: number) => Promise<void>;
    now?: () => number;
  } = {},
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? ORG_VERIFY_TIMEOUT_MS;
  const delaysMs = options.delaysMs ?? ORG_VERIFY_DELAYS_MS;
  const sleep = options.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? (() => Date.now());
  const started = now();
  let attempt = 0;
  let lastError = new Error('retryUntil exhausted');

  while (now() - started <= timeoutMs) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const delay = delaysMs[Math.min(attempt, delaysMs.length - 1)] ?? 1_000;
      attempt += 1;
      if (now() - started + delay > timeoutMs) break;
      await sleep(delay);
    }
  }
  throw lastError;
}
