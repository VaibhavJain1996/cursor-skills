import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

test('typescript 5.x loads for the AST guard', () => {
  const ts = loadTypescript();
  assert.equal(typeof ts.createSourceFile, 'function');
  assert.match(ts.version, /^5\./);
});
