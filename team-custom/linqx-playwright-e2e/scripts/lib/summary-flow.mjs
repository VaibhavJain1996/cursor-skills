import fs from 'node:fs';
import path from 'node:path';
import { EXIT_OK, EXIT_USAGE } from './exit-codes.mjs';
import { parseArgs } from './cli-args.mjs';
import { zipReportDir } from './zip-report.mjs';

function walkSuites(suites, visit) {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) visit(spec, suite);
    walkSuites(suite.suites, visit);
  }
}

function testOutcome(spec) {
  const tests = spec.tests ?? [];
  if (tests.length === 0) return 'notRun';
  const results = tests.flatMap((test) => test.results ?? []);
  if (results.length === 0) return 'notRun';
  if (tests.some((test) => test.status === 'unexpected' || test.results?.some((r) => r.status === 'failed' || r.status === 'timedOut'))) {
    return 'failed';
  }
  if (spec.ok === false) return 'failed';
  const annotations = [...(spec.tests ?? []).flatMap((t) => t.annotations ?? []), ...(spec.annotations ?? [])];
  if (annotations.some((a) => a.type === 'fixme') || tests.some((t) => t.status === 'skipped' && (t.annotations ?? []).some((a) => a.type === 'fixme'))) {
    return 'fixme';
  }
  if (tests.every((test) => test.status === 'skipped')) return 'skipped';
  return 'passed';
}

export function summarizeResults(report, { meta, now = new Date() } = {}) {
  const counts = { passed: 0, failed: 0, skipped: 0, fixme: 0, notRun: 0 };
  const fixmeReasons = [];
  let setupFailed = null;
  let setupPassed = true;

  walkSuites(report.suites, (spec, suite) => {
    const titlePath = `${suite.title ?? ''} ${spec.title ?? ''}`;
    const isSetup = /\bsetup\b/i.test(suite.title ?? '') || /auth\.setup/.test(spec.file ?? '');
    const outcome = testOutcome(spec);
    if (isSetup) {
      if (outcome === 'failed') {
        setupPassed = false;
        const err = spec.tests?.[0]?.results?.[0]?.error?.message ?? spec.title;
        setupFailed = err;
      }
      return;
    }
    if (!setupPassed && outcome === 'notRun') {
      counts.notRun += 1;
      return;
    }
    counts[outcome] = (counts[outcome] ?? 0) + 1;
    if (outcome === 'fixme') {
      const reason =
        spec.tests?.[0]?.annotations?.find((a) => a.type === 'fixme')?.description ?? spec.title;
      fixmeReasons.push(reason);
    }
  });

  const staleFixmes = [];
  for (const reason of fixmeReasons) {
    const match = String(reason).match(/\[SINCE (\d{4}-\d{2}-\d{2})\]/);
    if (!match) continue;
    const since = new Date(`${match[1]}T00:00:00Z`);
    const ageDays = (now.getTime() - since.getTime()) / (24 * 60 * 60 * 1000);
    if (ageDays > 14) staleFixmes.push(reason);
  }

  return { counts, setupFailed, setupPassed, fixmeReasons, staleFixmes, healer: meta ?? null };
}

export function runSummaryCli(argv, ctx = {}) {
  const parsed = parseArgs(argv);
  const resultsPath = parsed.flags.results ?? path.join('test-results', 'results.json');
  const metaPath = parsed.flags.meta;
  const ci = Boolean(parsed.flags.ci);
  if (!fs.existsSync(resultsPath)) {
    return { code: EXIT_OK, message: 'no results produced' };
  }
  let report;
  try {
    report = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
  } catch {
    return { code: EXIT_USAGE, message: 'malformed JSON' };
  }
  let meta = null;
  if (metaPath) {
    if (!fs.existsSync(metaPath)) return { code: EXIT_USAGE, message: `meta not found: ${metaPath}` };
    try {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    } catch {
      return { code: EXIT_USAGE, message: 'malformed healer meta JSON' };
    }
  }
  const summary = summarizeResults(report, { meta, now: ctx.now });
  const lines = [];
  if (summary.setupFailed) {
    const msg = `SETUP FAILED: ${summary.setupFailed}`;
    lines.push(msg);
    if (ci) lines.push(`##vso[task.logissue type=error]${msg}`);
  }
  lines.push(`run date: ${(ctx.now ?? new Date()).toISOString()}`);
  lines.push(`passed: ${summary.counts.passed}`);
  lines.push(`failed: ${summary.counts.failed}`);
  lines.push(`fixme: ${summary.counts.fixme}`);
  lines.push(`skipped: ${summary.counts.skipped}`);
  lines.push(`notRun: ${summary.counts.notRun}`);
  for (const reason of summary.fixmeReasons) lines.push(`fixme reason: ${reason}`);
  for (const reason of summary.staleFixmes) {
    const warn = `fixme older than 14d: ${reason}`;
    lines.push(warn);
    if (ci) lines.push(`##vso[task.logissue type=warning]${warn}`);
  }
  if (meta?.specs) {
    for (const [spec, state] of Object.entries(meta.specs)) {
      lines.push(`healer ${spec}: attempts=${state.attempts ?? 0} outcome=${state.outcome ?? ''}`);
      for (const warning of state.warnings ?? []) lines.push(`healer warning: ${warning}`);
    }
  }
  const orgLog = path.join(path.dirname(resultsPath), 'org-changes.json');
  if (fs.existsSync(orgLog)) {
    try {
      const changes = JSON.parse(fs.readFileSync(orgLog, 'utf8'));
      for (const change of changes) {
        lines.push(`org change: ${change.from} -> ${change.to} (${change.reason ?? 'switch'})`);
      }
    } catch {
      lines.push('org change: unreadable org-changes.json');
    }
  }
  const userLog = path.join(path.dirname(resultsPath), 'e2e-users-ledger.json');
  if (fs.existsSync(userLog)) {
    try {
      const users = JSON.parse(fs.readFileSync(userLog, 'utf8'));
      for (const user of users) {
        lines.push(`e2e user: ${user.userName} org=${user.org} role=${user.role} reused=${Boolean(user.reused)}`);
      }
    } catch {
      lines.push('e2e user: unreadable e2e-users-ledger.json');
    }
  }
  if (parsed.flags.zip) {
    const reportDir = parsed.flags.report ?? path.join(path.dirname(resultsPath), '..', 'playwright-report');
    const resolvedReport = fs.existsSync(reportDir)
      ? reportDir
      : path.join(process.cwd(), 'playwright-report');
    if (!fs.existsSync(resolvedReport)) {
      return { code: EXIT_USAGE, message: `playwright-report not found for --zip: ${resolvedReport}` };
    }
    zipReportDir(resolvedReport, parsed.flags.zip, { now: ctx.now });
    lines.push(`zip: ${parsed.flags.zip}`);
  }
  return { code: EXIT_OK, message: lines.join('\n') };
}
