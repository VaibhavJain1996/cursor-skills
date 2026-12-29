import fs from 'node:fs';
import path from 'node:path';

export const ORDERED_STAGES = [
  'preflight',
  'context',
  'branch',
  'brainstorm',
  'adapter',
  'planner',
  'review',
  'generate',
  'verify_heal',
  'report',
  'handoff',
];

export const PAUSE_STATUSES = new Set(['awaiting_review', 'interrupted', 'awaiting_handoff']);
export const TERMINAL_STATUSES = new Set(['completed', 'cancelled', 'failed', 'expired']);
export const EXPIRY_MS = 72 * 60 * 60 * 1000;
export const EXPIRY_CHECK_MS = 15 * 60 * 1000;

export function statePath(e2eRoot, runId) {
  return path.join(e2eRoot, '.runs', runId, 'state.json');
}

export function createInitialState({ runId, storyId, now = new Date() }) {
  const iso = now.toISOString();
  return {
    runId,
    storyId: String(storyId),
    slug: null,
    status: 'running',
    lastCompletedStage: null,
    currentStage: 'preflight',
    storySha256: null,
    planSha256: null,
    reviewPostedAt: null,
    changeRequests: 0,
    interruptedFrom: null,
    cleanupFailed: false,
    startedAt: iso,
    updatedAt: iso,
    expiresAt: null,
  };
}

export function readState(e2eRoot, runId) {
  const filePath = statePath(e2eRoot, runId);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function writeState(e2eRoot, state, now = new Date()) {
  const next = { ...state, updatedAt: now.toISOString() };
  const filePath = statePath(e2eRoot, next.runId);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  return next;
}

export function listRunStates(e2eRoot) {
  const runsDir = path.join(e2eRoot, '.runs');
  if (!fs.existsSync(runsDir)) return [];
  const states = [];
  for (const entry of fs.readdirSync(runsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const state = readState(e2eRoot, entry.name);
    if (state) states.push(state);
  }
  return states;
}

export function nextStage(stage) {
  if (stage == null) return ORDERED_STAGES[0];
  const idx = ORDERED_STAGES.indexOf(stage);
  if (idx < 0 || idx === ORDERED_STAGES.length - 1) return null;
  return ORDERED_STAGES[idx + 1];
}

export function markStageComplete(state, stage, now = new Date()) {
  return {
    ...state,
    lastCompletedStage: stage,
    currentStage: nextStage(stage),
    updatedAt: now.toISOString(),
  };
}

export function enterPause(state, status, now = new Date()) {
  return {
    ...state,
    status,
    expiresAt: new Date(now.getTime() + EXPIRY_MS).toISOString(),
    updatedAt: now.toISOString(),
  };
}

export function isExpired(state, now = new Date()) {
  if (!state?.expiresAt) return false;
  if (!PAUSE_STATUSES.has(state.status) && state.status !== 'interrupted') return false;
  return Date.parse(state.expiresAt) <= now.getTime();
}

export function storyPaths(storyId, slug) {
  return {
    plan: `e2e/specs/${storyId}-${slug}.md`,
    sidecar: `e2e/specs/${storyId}-${slug}.approval.json`,
    testsDir: `e2e/tests/${storyId}-${slug}`,
    seed: 'e2e/tests/seed*.spec.ts',
  };
}
