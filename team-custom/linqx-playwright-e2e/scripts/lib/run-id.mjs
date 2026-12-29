/** Spec Sec 2: interactive runId is `<story-id>-<YYYYMMDD-HHmmss>`. Runner harness owns runId on the VM. */
export function generateRunId(storyId, now = new Date()) {
  const id = String(storyId ?? '').trim();
  if (!/^\d+$/.test(id)) {
    throw new Error('story id must be numeric');
  }
  const pad = (value) => String(value).padStart(2, '0');
  const stamp =
    `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}` +
    `-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  return `${id}-${stamp}`;
}

export function timestampFromRunId(runId) {
  const match = String(runId ?? '').match(/-(\d{8}-\d{6})$/);
  return match ? match[1] : '';
}
