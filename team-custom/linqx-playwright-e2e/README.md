# linqx-playwright-e2e

Cursor plugin that generates Playwright scripts for a completed `frac-pro-ops` user story: intake, brainstorming, adapter, Planner, review gate, Generator, verify/heal, report, and runner handoff as a PR into `playwright_exploration`.

Approved spec: [`docs/spec-v14.md`](docs/spec-v14.md). Human gates kept by the spec: plan `Approved` and `Push <id>`. Those gates live in `scripts/lib/review-gate.mjs` and `scripts/lib/push-gate.mjs`.

Interactive entry points are the skills `e2e-story`, `e2e-generate`, and `e2e-heal`. Slash commands were removed in 0.2.0.

## Workflow

1. `e2e-story` — dependency checks, `runId`, intake, non-interactive `brainstorming`, adapter, Planner, stop at review.
2. Approver runs `approval.mjs approve`.
3. `e2e-generate` — Generator, headed verify, `e2e-heal` (max 3), headless check, `summary.mjs`.
4. On the E2E Runner, `scripts/runner.mjs` owns the same sequence with stage prompts S1–S4. Push/PR only after `Push <id>`.

## Tests

```bash
cd team-custom/linqx-playwright-e2e
npm install
npm test
npm run check:prototype
npm run check:ci
cd templates/e2e && npm ci && npx tsc --noEmit -p ../tsconfig.json
```

Node >= 22. Tests use synthetic identities such as `approver@example.com`. No live QA or ADO calls.

## Approvers file

The plugin never hardcodes approver IDs or emails.

1. Copy `templates/e2e/approvers.example.json` to a gitignored `e2e/.approvers.json` (or set `E2E_APPROVERS_FILE`).
2. Replace placeholders with real IDs and emails only in that uncommitted file.
3. On the runner VM the allowlist is `/etc/e2e-approvers.json`.

QA credentials are pre-mapped to `PlaywrightAutomation`. The plugin does not pick or switch orgs.

## Live validation still required

- QA smoke: `auth.setup.ts` + `seed.spec.ts` after B2C login (credentials already mapped to `PlaywrightAutomation`)
- E2E Runner VM: Cursor CLI + `xvfb-run -a`, root-owned marker/approvers files, vaulted secrets
