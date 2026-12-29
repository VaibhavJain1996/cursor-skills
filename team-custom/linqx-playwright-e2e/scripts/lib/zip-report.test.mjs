import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { crc32, listZipNames, zipReportDir } from './zip-report.mjs';
import { makeTempDir, writeFile } from './test-helpers.mjs';

test('crc32 matches a known vector', () => {
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
});

test('zipReportDir puts index.html at the archive root', () => {
  const dir = makeTempDir();
  const report = path.join(dir, 'playwright-report');
  writeFile(path.join(report, 'index.html'), '<html>report</html>');
  writeFile(path.join(report, 'data', 'results.json'), '{}');
  const out = path.join(dir, 'report.zip');
  zipReportDir(report, out);
  const names = listZipNames(out);
  assert.deepEqual(names.sort(), ['data/results.json', 'index.html']);
  assert.equal(fs.readFileSync(out).subarray(0, 2).toString(), 'PK');
});
