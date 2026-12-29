---
name: e2e-reporting
description: Use when summarizing a Playwright E2E run from results.json, including setup failure, fixme counts, healer-meta warnings, and the zipped HTML report.
---

# E2E reporting

`node scripts/summary.mjs [--results <path>] [--meta <path>] [--state <path>] [--ci] [--zip <out.zip>]`

- Walk `results.json` `suites` recursively. Never trust top-level `stats`.
- Setup `unexpected` prints `SETUP FAILED: <error>` and counts empty results as `notRun`.
- Report run date, passed, failed, fixme (separate from skipped), notRun, traces, healer attempts, hardcoded-literal warnings.
- Flag `[SINCE YYYY-MM-DD]` older than 14 days.
- Missing `results.json` prints `no results produced` and exits 0.
- `--zip` writes a real zip of `playwright-report/` with `index.html` at the archive root (Node `zlib`).

No agent produces the final summary; the orchestrator or harness runs this script. Spec Sec 5.1 and Sec 7.
