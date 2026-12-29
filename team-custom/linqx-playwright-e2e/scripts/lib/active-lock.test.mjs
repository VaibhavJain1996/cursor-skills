import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { acquireLock, currentHarnessIdentity, lockIsHeld, ownsLock, readLock, releaseLock, takeoverLock } from './active-lock.mjs';
import { makeTempDir } from './test-helpers.mjs';

test('O_EXCL lock acquire refuses a second holder', () => {
  const e2eRoot = path.join(makeTempDir(), 'e2e');
  const identity = currentHarnessIdentity();
  acquireLock(e2eRoot, { ...identity, runId: 'r1', storyId: '1', startedAt: new Date().toISOString() });
  assert.throws(() => acquireLock(e2eRoot, { ...identity, runId: 'r2', storyId: '2', startedAt: new Date().toISOString() }));
  assert.equal(lockIsHeld(readLock(e2eRoot)), true);
  releaseLock(e2eRoot);
});

test('takeover rewrites the same runId atomically', () => {
  const e2eRoot = path.join(makeTempDir(), 'e2e');
  const identity = currentHarnessIdentity();
  acquireLock(e2eRoot, { harnessPid: 1, harnessStartTime: 'old', runId: 'r1', storyId: '1', startedAt: 't' });
  takeoverLock(e2eRoot, { ...identity, runId: 'r1', storyId: '1', startedAt: 't' });
  const lock = readLock(e2eRoot);
  assert.equal(ownsLock(lock, { ...identity, runId: 'r1' }), true);
  releaseLock(e2eRoot);
});

test('reused PID with a different start time is not treated as held', () => {
  const lock = { harnessPid: process.pid, harnessStartTime: 'not-the-real-start', runId: 'r1' };
  assert.equal(lockIsHeld(lock), false);
});
