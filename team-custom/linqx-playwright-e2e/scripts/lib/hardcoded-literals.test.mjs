import test from 'node:test';
import assert from 'node:assert/strict';
import { newHardcodedLiterals } from './hardcoded-literals.mjs';

test('new hardcoded well/stage literals are reported for @mutating specs', () => {
  const before = `test('x', { tag: ['@mutating'] }, async () => {});\n`;
  const after = `test('x', { tag: ['@mutating'] }, async () => { const well = 'WELL-1042'; });\n`;
  assert.deepEqual(newHardcodedLiterals(before, after), ['WELL-1042']);
});
