---
name: e2e-reporting
description: Use when summarizing a Playwright E2E run from results.json, including setup failure, fixme counts, and healer-meta warnings.
---

# E2E reporting (M0 stub)

`node scripts/summary.mjs [--results <path>] [--meta <path>] [--ci] [--zip <out.zip>]`. Missing `results.json` prints `no results produced` and exits 0. Walk `suites` recursively. Spec Sec 5.1.
