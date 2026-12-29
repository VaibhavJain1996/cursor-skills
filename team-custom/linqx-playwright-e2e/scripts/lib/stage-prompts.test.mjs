import test from 'node:test';
import assert from 'node:assert/strict';
import { stagePromptS1, stagePromptS2, stagePromptS3, stagePromptS4 } from './stage-prompts.mjs';

test('stage prompts carry the guardrails preamble and stop conditions', () => {
  assert.match(stagePromptS1({ runId: 'r1', storyId: '1' }), /story\.json/);
  assert.match(stagePromptS1({ runId: 'r1', storyId: '1' }), /Do not run the Planner/);
  assert.match(stagePromptS2({ runId: 'r1', storyId: '1', slug: 'story', plannerInput: 'INPUT' }), /INPUT/);
  assert.match(stagePromptS3({ runId: 'r1', storyId: '1', slug: 'story' }), /Do not run approval\.mjs check/);
  assert.match(stagePromptS4({ runId: 'r1', specPath: 'e2e/tests/a.spec.ts' }), /Never call healer-guard/);
  assert.match(stagePromptS4({ runId: 'r1', specPath: 'x' }), /LINQX Guardrails Preamble/);
});
