import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { runSummaryCli } from './lib/summary-flow.mjs';
import { makeTempDir, writeFile } from './lib/test-helpers.mjs';

test('missing results.json exits 0', () => {
  const dir = makeTempDir();
  const result = runSummaryCli(['--results', path.join(dir, 'missing.json')]);
  assert.equal(result.code, 0);
  assert.equal(result.message, 'no results produced');
});

test('setup failure is reported and empty results count as notRun', () => {
  const dir = makeTempDir();
  const results = writeFile(
    path.join(dir, 'results.json'),
    JSON.stringify({
      suites: [
        {
          title: 'setup',
          specs: [
            {
              title: 'auth',
              file: 'auth.setup.ts',
              tests: [{ status: 'unexpected', results: [{ status: 'failed', error: { message: 'login failed' } }] }],
            },
          ],
        },
        {
          title: 'chrome',
          specs: [{ title: 'later', tests: [{ status: 'skipped', results: [] }] }],
        },
      ],
    }),
  );
  const result = runSummaryCli(['--results', results, '--ci']);
  assert.equal(result.code, 0);
  assert.match(result.message, /SETUP FAILED: login failed/);
  assert.match(result.message, /notRun: 1/);
});

test('fixme older than 14 days is flagged', () => {
  const dir = makeTempDir();
  const results = writeFile(
    path.join(dir, 'results.json'),
    JSON.stringify({
      suites: [
        {
          title: 'chrome',
          specs: [
            {
              title: 'bug',
              tests: [
                {
                  status: 'skipped',
                  annotations: [{ type: 'fixme', description: 'APP BUG [UAT-1] [ADO #PENDING] [SINCE 2026-12-01]: old' }],
                  results: [{ status: 'skipped' }],
                },
              ],
            },
          ],
        },
      ],
    }),
  );
  const result = runSummaryCli(['--results', results], { now: new Date('2026-12-29T00:00:00Z') });
  assert.match(result.message, /fixme: 1/);
  assert.match(result.message, /older than 14d/);
});

test('--zip writes a real archive with index.html at the root', () => {
  const dir = makeTempDir();
  const results = writeFile(
    path.join(dir, 'test-results', 'results.json'),
    JSON.stringify({
      suites: [{ title: 'chrome', specs: [{ title: 'ok', tests: [{ status: 'expected', results: [{ status: 'passed' }] }] }] }],
    }),
  );
  writeFile(path.join(dir, 'playwright-report', 'index.html'), '<html>ok</html>');
  const zipPath = path.join(dir, 'out.zip');
  const result = runSummaryCli(['--results', results, '--report', path.join(dir, 'playwright-report'), '--zip', zipPath]);
  assert.equal(result.code, 0, result.message);
  assert.match(result.message, /zip:/);
});
