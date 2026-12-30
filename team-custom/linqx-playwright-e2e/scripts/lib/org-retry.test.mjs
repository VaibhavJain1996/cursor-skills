import test from 'node:test';
import assert from 'node:assert/strict';
import { retryUntil, verifyOrgMatch } from './org-retry.mjs';

test('retryUntil returns on the first successful attempt', async () => {
  let calls = 0;
  const result = await retryUntil(
    async () => {
      calls += 1;
      return 'ok';
    },
    { timeoutMs: 90_000, delaysMs: [1, 2, 4], sleep: async () => {} },
  );
  assert.equal(result, 'ok');
  assert.equal(calls, 1);
});

test('retryUntil backs off until the predicate succeeds', async () => {
  let calls = 0;
  const slept = [];
  const result = await retryUntil(
    async () => {
      calls += 1;
      if (calls < 3) throw new Error('stale org');
      return 'ProFrac';
    },
    {
      timeoutMs: 90_000,
      delaysMs: [10, 20, 40],
      sleep: async (ms) => {
        slept.push(ms);
      },
    },
  );
  assert.equal(result, 'ProFrac');
  assert.equal(calls, 3);
  assert.deepEqual(slept, [10, 20]);
});

test('retryUntil stops after the timeout budget', async () => {
  let now = 0;
  await assert.rejects(
    () =>
      retryUntil(
        async () => {
          now += 40_000;
          throw new Error('still PlaywrightAutomation');
        },
        {
          timeoutMs: 90_000,
          delaysMs: [1_000, 2_000, 4_000],
          now: () => now,
          sleep: async (ms) => {
            now += ms;
          },
        },
      ),
    /still PlaywrightAutomation/,
  );
});

test('verifyOrgMatch accepts the same org ignoring surrounding space', () => {
  assert.equal(verifyOrgMatch(' PlaywrightAutomation ', 'PlaywrightAutomation'), true);
  assert.equal(verifyOrgMatch('ProFrac', 'PlaywrightAutomation'), false);
});
