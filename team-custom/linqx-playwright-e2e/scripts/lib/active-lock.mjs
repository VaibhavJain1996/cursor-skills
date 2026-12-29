import fs from 'node:fs';
import path from 'node:path';

export function lockPath(e2eRoot) {
  return path.join(e2eRoot, '.runs', 'active.lock');
}

export function takeoverPath(e2eRoot) {
  return path.join(e2eRoot, '.runs', 'active.lock.takeover');
}

export function readProcStartTime(pid, { procRoot = '/proc' } = {}) {
  try {
    const stat = fs.readFileSync(path.join(procRoot, String(pid), 'stat'), 'utf8');
    const close = stat.lastIndexOf(')');
    const fields = stat.slice(close + 2).split(' ');
    return fields[19] ?? null; // starttime is field 22 overall; index 19 after comm
  } catch {
    return null;
  }
}

export function pidAlive(pid, { kill = process.kill } = {}) {
  try {
    kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function readLock(e2eRoot) {
  const filePath = lockPath(e2eRoot);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function lockIsHeld(lock, opts = {}) {
  if (!lock?.harnessPid) return false;
  if (!pidAlive(lock.harnessPid, opts)) return false;
  const start = readProcStartTime(lock.harnessPid, opts);
  if (start == null) return pidAlive(lock.harnessPid, opts);
  return String(start) === String(lock.harnessStartTime);
}

export function acquireLock(e2eRoot, payload) {
  fs.mkdirSync(path.join(e2eRoot, '.runs'), { recursive: true });
  const filePath = lockPath(e2eRoot);
  const fd = fs.openSync(filePath, 'wx');
  try {
    fs.writeFileSync(fd, `${JSON.stringify(payload, null, 2)}\n`);
  } finally {
    fs.closeSync(fd);
  }
  return payload;
}

export function takeoverLock(e2eRoot, nextPayload) {
  fs.mkdirSync(path.join(e2eRoot, '.runs'), { recursive: true });
  const tmp = takeoverPath(e2eRoot);
  fs.writeFileSync(tmp, `${JSON.stringify(nextPayload, null, 2)}\n`, 'utf8');
  fs.renameSync(tmp, lockPath(e2eRoot));
  return nextPayload;
}

export function releaseLock(e2eRoot) {
  const filePath = lockPath(e2eRoot);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
}

export function ownsLock(lock, { harnessPid, harnessStartTime, runId }) {
  return (
    lock &&
    Number(lock.harnessPid) === Number(harnessPid) &&
    String(lock.harnessStartTime) === String(harnessStartTime) &&
    String(lock.runId) === String(runId)
  );
}

export function currentHarnessIdentity({ pid = process.pid, procRoot = '/proc' } = {}) {
  return {
    harnessPid: pid,
    harnessStartTime: readProcStartTime(pid, { procRoot }) ?? String(pid),
  };
}
