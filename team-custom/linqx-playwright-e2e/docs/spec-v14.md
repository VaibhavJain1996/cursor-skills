# LINQX Playwright Testing Plugin — Specification (v14)

![LINQX Playwright E2E plugin workflow (spec v14)](./linqx-e2e-plugin-workflow-v14.png)

*Workflow diagram exported from the [FigJam board](https://www.figma.com/board/YiJx73QckL8G38LaUoQ3Ai). The PNG sits next to this spec so it renders directly in the repo.*

**Status:** APPROVED by Rishabh Suri (Dec 29, 2026) — Build-Ready v14 (Post-Rotation 12 + Ripples R1–R15 — 0 High remaining)  
**Owner:** Rishabh Suri (WalkingTree / LINQX)  
**Target App:** `frac-pro-ops` (`fracproop-ui` Angular 9.1, Spring Boot behind `gateway-service`, MongoDB) | **ADO:** `Stratagen` / `FracPro-OPS`  
**Distribution:** Independent Cursor plugin in `rishabhsuri1/cursor-skills/team-custom/linqx-playwright-testing/`  
**Environments:** QA (`https://ops-qa.fracpro.ai`, primary; default snapshot org `PlaywrightAutomation`, with org seed when a story names another org); UAT (`https://ops-uat.fracpro.ai`, `@readonly` smoke only in v1 — **ASSUMPTION**)  
**Interim Runner:** **E2E Runner** (dedicated Grok Bot running Cursor CLI exclusively on its own VM; no Mac fallback; no ADO board)

---

## 1. Purpose, Scope & Non-Goals

Standalone Cursor plugin automating Playwright E2E authoring and maintenance for completed `frac-pro-ops` user stories under **"agents propose, plain deterministic Playwright decides."**

- **In scope:** Non-interactive pre-Planner **`brainstorming`** step + structured adapter (`e2e/.runs/<runId>/planner-input.md`) -> Playwright's **Planner -> Human Review Gate -> Generator -> Healer** loop in Cursor via **`playwright-test`** MCP (`packages/playwright/src/agents/generateAgents.ts` L52–59); deterministic enforcement via `e2e/scripts/{approval.mjs, healer-guard.mjs, summary.mjs}` with unit tests; interim headed QA execution (interactive dev/QA first, then **E2E Runner**); deterministic headless **Azure DevOps Pipelines** (zero LLM in CI); HTML + JSON + JUnit reporting via shared `summary.mjs`.
- **Non-goals:** Not folded into `linqx-dev-loop`; **does not own Git branching** (delegates to `linqx-branching-strategy`); **does not own QA snapshot creation, restore, or reload** (owned by a separate DevOps pipeline); no unit/component tests; zero LLM in CI pass/fail gate; no `chat-ai`/LivePlus in v1; no pre-authored click-by-click test cases; no ADO board; no `@quarantine` tier in v1; no mutating runs on UAT in v1 (**ASSUMPTION**).

---

## 2. Plugin Contents, Packaging & Compatibility

Published at `rishabhsuri1/cursor-skills/team-custom/linqx-playwright-testing/`:

| Artifact | Path (in plugin) | Purpose |
| --- | --- | --- |
| **Manifest & Changelog** | `.cursor-plugin/plugin.json`, `CHANGELOG.md` | Semver metadata + `linqxDependencies` (Appendix A.1): `superpowers/brainstorming`, `playwright-best-practices` `1.2`, `linqx-branching-strategy` `>=1.4.0`, `playwright-test MCP`. |
| **Workflow skill** | `skills/linqx-e2e-story/SKILL.md` | Orchestrates state machine (Context Pull -> `brainstorming` -> Adapter -> Planner -> Review Gate -> Generator -> Healer), generates `runId` (`<story-id>-<YYYYMMDD-HHmmss>`) in **interactive mode only** (on the E2E Runner, the harness creates `runId` and passes it to stage prompts S1–S4), injects Guardrails Preamble, calls `e2e/scripts/*.mjs`, delegates branching to `linqx-branching-strategy`. |
| **Upgrade skill** | `skills/linqx-playwright-upgrade/SKILL.md` | Bumps `@playwright/test`, runs `init-agents`, diffs/recopies `.cursor/agents/`, cleans `e2e/.claude/` & `e2e/.mcp.json`, applies optional `model:` strip, resyncs `e2e/scripts/` when `.plugin-version` differs, verifies `.cursor/mcp.json` & pinned `playwright-best-practices`. |
| **Guardrails rule** | `rules/linqx-playwright-guardrails.mdc` | Frontmatter: `alwaysApply: false`, `globs: ["e2e/**"]` (enforcement lives in scripts). |
| **Commands (3)** | `commands/{e2e-story, e2e-generate, e2e-heal}.md` | Interactive-mode-only slash commands (`/e2e-story`, `/e2e-generate`, `/e2e-heal`); E2E Runner uses stage prompts S1–S4 (Sec 8.4). |
| **Scripts & Tests** | `scripts/{approval, healer-guard, summary}.mjs`, `scripts/*.test.mjs` | Copied to `e2e/scripts/` with `e2e/scripts/.plugin-version`; tested via `node --test` in plugin CI. |
| **Mirrored templates** | `templates/tsconfig.json`, `templates/mcp.json`, `templates/e2e/{package.json, package-lock.json, approvers.example.json, ...}`, `templates/azure-pipelines/e2e-playwright.yml` | Complete mirrored `e2e/` tree so `cd templates/e2e && npm ci && npx tsc --noEmit -p ../tsconfig.json` passes in plugin CI. |

### 2.1 Compatibility & Rollback / Uninstall
- **Runtime:** Node `>= 22.x` (Mac `v24.15.0`), CommonJS (`e2e/package.json` omits `"type": "module"` so `__dirname` works); `@playwright/test >= 1.56.0` (verified `1.66.1`); `dotenv >= 16.4` (verified `quiet: true` compiles on `16.6.1`); **`typescript@^5.9.0` pinned to 5.x** (TS 7.x drops `createSourceFile` needed by `healer-guard.mjs`); Google Chrome (`channel: 'chrome'` for `window.chrome` guard); macOS/Linux (Windows `cmd /c` per `generateAgents.ts` L52–53).
- **Required skill checks:** `/e2e-story` (interactive) and runner `preflight` / stage prompt S1 search for `brainstorming/SKILL.md` by glob under Cursor's installed plugin cache and marketplace paths (no hardcoded SHA); if missing, abort with `"Required skill superpowers/brainstorming not found; install the superpowers plugin."` Also check installed `linqx-branching-strategy` version is `>= 1.4.0` and warn otherwise.
- **Rollback / Uninstall:** Finish/cancel active runs first. Roll back plugin via prior marketplace commit or `git revert` of the Playwright-bump PR. Full uninstall: disable plugin, remove `playwright-test` from `.cursor/mcp.json`, delete `e2e/.auth/` and `e2e/.runs/`.

---

## 3. MCP Wiring, Cursor Compatibility & Repo Setup

### 3.1 `playwright-test` MCP Server (Root `.cursor/mcp.json`)
Test Agents require `playwright-test` (`generateAgents.ts` L52–59), **not** `@playwright/mcp` (kept for ad-hoc browsing only). Launch from `e2e/node_modules`—never bare `npx playwright` from repo root. Because `npm --prefix e2e` keeps cwd at repo root, `-c e2e/playwright.config.ts` is mandatory:
```json
{ "mcpServers": { "playwright-test": { "command": "npm", "args": ["--prefix", "e2e", "exec", "--", "playwright", "run-test-mcp-server", "-c", "e2e/playwright.config.ts"] } } }
```
(Alternative: `./e2e/node_modules/.bin/playwright` with the same `-c` arg; Windows uses `cmd /c`.) `run-test-mcp-server` is headed by default only when `DISPLAY` is set on Linux (`testContext.js`); on headless Linux, wrap with `xvfb-run -a`.

### 3.2 Cursor Subagents & Bootstrap / Upgrade
Copy `playwright-test-{planner,generator,healer}.md` verbatim from `init-agents --loop=claude` into `frac-pro-ops/.cursor/agents/`—**never hand-edit**. Claude's `tools:` list is not enforced by Cursor (`cursor.com/docs/context/subagents`).
- **Bootstrap pass criterion:** `playwright-test` starts and all three subagents invoke `planner_setup_page`, `generator_setup_page`, and `test_run`.
- **`model: sonnet` fallback (**ASSUMPTION**):** If bootstrap shows Cursor rejects `model: sonnet`, `linqx-playwright-upgrade` runs one scripted post-copy step removing the `model:` line (Cursor uses `inherit`); body stays verbatim.
- **Bootstrap / Upgrade commands:** In `e2e/`, install/bump `@playwright/test`, `dotenv`, `typescript@^5.9.0`, run `npx playwright install chrome && npx playwright init-agents --loop=claude`, diff against `../.cursor/agents`, copy `playwright-test-*.md` to `../.cursor/agents/`, **`rm -rf .claude .mcp.json`**, resync `e2e/scripts/` if `.plugin-version` changed, verify root `.cursor/mcp.json`, run smoke check, commit in one PR.

### 3.3 Target Repo Layout (`frac-pro-ops`) & Branching Reference
```text
frac-pro-ops/
├── .cursor/{mcp.json, agents/playwright-test-{planner,generator,healer}.md}
├── e2e/                         # Isolated CommonJS; gitignores .env, .approvers.json, .auth/, .runs/, .claude/, .mcp.json, playwright-report/, test-results/
│   ├── package.json, package-lock.json, playwright.config.ts, approvers.example.json, .env.example, .gitignore
│   ├── config/env.ts            # E2E_BASE_URL allowlist kill switch + constant orgName 'PlaywrightAutomation'; requireCredentials() for auth.setup.ts
│   ├── scripts/{approval.mjs, healer-guard.mjs, summary.mjs, .plugin-version}
│   ├── fixtures/{test.ts, offline-sync.ts}
│   ├── specs/<story-id>-<slug>.md & <story-id>-<slug>.approval.json
│   └── tests/{auth.setup.ts, seed.spec.ts, seed.<flow>.spec.ts, <story-id>-<slug>/*.spec.ts}
└── azure-pipelines/e2e-playwright.yml
```
- **Branching (delegated):** The plugin does **not** define branching rules. Follow **the E2E section of `linqx-branching-strategy` v1.4.0 (pending approval)** (overrides 0.1–0.3, 0.6, 0.6a, 1.2, 1.4, 2.1–4.2, 6.1, 6.4, and Sec 7 for `e2e/` work: long-lived trunk `E2E_BASE_BRANCH` = `playwright_exploration` already on `origin` at `2ba44ca75b`, short-lived `<work item ID>-<short-description>-e2e` branches (on the E2E Runner, `<short-description>` is the harness-computed `slug`, Sec 8.2) pushed and PR'd into `playwright_exploration` only after explicit approval, scheduled sync from `unified_production` into `playwright_exploration` via PR).

---

## 4. Workflow, Brainstorming Contract, Adapter & Recovery

```text
[0. TRIGGER & PREFLIGHT] Runner: allowlisted trigger -> O_EXCL `active.lock` -> harness checks `git status --porcelain` clean, `origin/${E2E_BASE_BRANCH}` (`playwright_exploration`) exists, `auth.setup.ts` confirms `PlaywrightAutomation` selectable in QA (outbound-off is a DevOps invariant recorded at M0)
      ▼
[1. CONTEXT PULL] Runner: harness fetches ADO US #<id> (UAT-1..N) via `ADO_READONLY_PAT`, computes deterministic `slug` (Sec 8.2), writes `e2e/.runs/<runId>/story.json` (with `slug` & canonical paths), and records `slug` + `storySha256` in `state.json` (re-checked before Planner); stage prompt S1 reads `story.json` (never calls ADO). Interactive: dev's own ADO access. Plus `docs/designs/<id>/approved.md` (if present).
      ▼
[2. BRANCH]       Runner: harness fetches `origin/playwright_exploration` and creates `<id>-<slug>-e2e` using `state.json` `slug` (appending `-<runId timestamp>` if it exists; agent never switches branches; on `Resume`, reuses `slug` and re-creates only if absent). Interactive: per `linqx-branching-strategy`.
      ▼
[3. BRAINSTORM]   (runner: stage prompt S1, Sec 8.4) Invoke superpowers `brainstorming` (non-interactive contract, Sec 4.1) -> `e2e/.runs/<runId>/brainstorm.md`; adapt into `e2e/.runs/<runId>/planner-input.md` -> harness runs `approval.mjs validate-input` (1 retry)
      ▼
[4. PLANNER]      (runner: stage prompt S2, Sec 8.4) Harness re-checks `storySha256` -> playwright-test-planner (+ preamble + inline `planner-input.md`) -> `planner_save_plan` -> `e2e/specs/<id>-<slug>.md` -> harness runs `approval.mjs validate <spec>` (1 retry with errors appended; else `failed`, terminal cleanup, release lock)
      ▼
[5. REVIEW GATE]  <-- HARD STOP (single human gate). Interactive: `/e2e-story` ends; approver runs `approval.mjs approve` -> `/e2e-generate <id>`.
                  E2E Runner (M3): harness posts plan + `planSha256` + commands (`Approved <id>` / `Changes <id>: <notes>` / `Cancel <id>`), pauses in `awaiting_review` (72h expiry checked every 15m + on every command/trigger).
      ▼
[6. GENERATOR]    (runner: stage prompt S3, Sec 8.4) Harness runs `approval.mjs check <spec>` with `E2E_RUNNER_SECRET` (exit 0; S3 skips agent-side `check`) -> playwright-test-generator -> `e2e/tests/<id>-<slug>/*.spec.ts` (`// [UAT-n]`)
      ▼
[7. VERIFY & HEALER] (runner: harness + stage prompt S4, Sec 8.4) Harness runs headed Playwright -> on failure, harness calls `healer-guard.mjs before` -> S4 Healer (1 attempt; never calls guard) -> `healer-guard.mjs after` (max 3/spec) -> headless check
      ▼
[8. REPORT & HANDOFF] Harness runs `summary.mjs --zip` -> posts summary + zipped HTML report -> commits `e2e/` locally (bot identity), enters `awaiting_handoff` (72h), posts diff + SHA + `Push <id>` / `Cancel <id>` -> on allowlisted `Push <id>`, harness pushes story branch & creates PR into `playwright_exploration` via `E2E_RUNNER_GIT_PAT`, posts PR URL, switches back to `playwright_exploration`, marks `completed`, releases `active.lock` (PR review/merge stay human; `failed`/`cancelled`/`expired` runs execute terminal cleanup into `leftovers/` before lock release)
```

### 4.1 Brainstorming Invocation Contract & Structured Adapter
Because superpowers `brainstorming` natively asks clarifying questions, offers a visual companion, enforces a design-approval HARD-GATE, commits to `docs/superpowers/specs/`, and ends by invoking `writing-plans`, `linqx-e2e-story` invokes it under a strict **non-interactive override contract**:
1. **Complete brief:** The ADO story, `UAT-1..N`, and `docs/designs/<id>/approved.md` (if present) are the complete brief. Ask **zero** clarifying questions; list any open points as explicit assumptions.
2. **No interactive detours:** Do **not** launch or offer the visual companion; **skip** `brainstorming`'s design-approval HARD-GATE and spec-review gate (the human plan review in Step 5 is the single gate).
3. **No repo writes or commits:** Do **not** write to `docs/superpowers/` and do **not** run `git commit`. Write the brainstorm output exclusively to gitignored **`e2e/.runs/<runId>/brainstorm.md`**.
4. **No `writing-plans` hand-off:** Do **not** invoke `writing-plans`; return control directly to `linqx-e2e-story`.

**Structured Adapter (`e2e/.runs/<runId>/brainstorm.md` -> `e2e/.runs/<runId>/planner-input.md`):**
- Reads `brainstorm.md` + ADO metadata (`id`, `title`, `UAT-1..N`, design doc path) and emits structured Markdown with **six required headings**:
  1. `# Story Context`: ADO ID, title, target env (`E2E_BASE_URL`), org (`PlaywrightAutomation`), design doc link.
  2. `## Acceptance Criteria`: Numbered `[UAT-1]`..`[UAT-n]` verbatim from ADO.
  3. `## Brainstormed Scenarios & Edge Cases`: Distilled happy-path, negative, boundary, and business-rule checks mapped to `[UAT-n]`.
  4. `## Additional Suggested Scenarios (no UAT mapping)`: Extra brainstormed edge cases for human reviewer consideration.
  5. `## Per-Flow Test Data Notes`: Flow-specific data approach (e.g., create in-progress Field Ticket via `+` icon; handle completed tickets case by case; read-only where no writes occur).
  6. `## Required Output Paths`: `**Seed:** e2e/tests/seed*.spec.ts`, plan `e2e/specs/<id>-<slug>.md`, `**File:** e2e/tests/<id>-<slug>/<scenario>.spec.ts` (on the E2E Runner, the adapter copies the exact harness-computed `slug` and paths from `story.json` rather than deriving its own).
- Validated by `approval.mjs validate-input <planner-input.md>` before Planner runs (`validate-input` requires the six headings above and also permits the optional `## Reviewer Change Requests` heading appended by `Changes <id>: <notes>`). The orchestrator passes the **contents** of `planner-input.md` **inline** in the Planner prompt, instructing Planner to cover every `[UAT-n]`, apply the per-flow data notes in `### Test data`, and add a concise **Brainstorm coverage** note in the plan overview listing included and excluded brainstormed scenarios (so reviewers have durable visibility even though `.runs/` is gitignored).

### 4.2 Plan Format, Paths & Approver Identity Allowlist
- `planner_save_plan` (`plannerTools.js`) writes a fixed template with backtick-wrapped paths and overwrites on reruns; `generator_write_test` (`generatorTools.js`) requires paths inside `e2e/tests`. Therefore: **no YAML frontmatter** in `.md` plans; Planner puts `### Test data` and a **Brainstorm coverage** note in `overview`, tags scenarios `[UAT-n]`, and emits `**File:** e2e/tests/<story-id>-<slug>/<scenario>.spec.ts` and `**Seed:** e2e/tests/seed*.spec.ts`.
- **Identity allowlist & HMAC runner approval:** The approver list is an **external, uncommitted config file** whose path comes from the env var **`E2E_APPROVERS_FILE`**. Interactive default (when `E2E_APPROVERS_FILE` is unset): gitignored **`e2e/.approvers.json`**; a committed **`e2e/approvers.example.json`** holds **placeholders only**. Schema: `{ "approvers": [ { "name": "<approver-name>", "ids": ["<teams-or-aad-user-id>", "<ado-identity-id>"], "emails": ["<approver-email>"] }, ... ] }` for **Rishabh Suri**, **Rupesh**, and **Pulkit Singhal** (no secrets); each entry's `ids` may hold both the Teams/AAD user id and the ADO identity id. **No real approver IDs or emails appear in this spec, in plugin code, or in any committed file.** Matching: `ids` trimmed and compared **exact**; `emails` trimmed and compared **case-insensitively**; **no display-name matching**. On the runner VM, `approval.mjs` reads the allowlist from a root-owned copy **`/etc/e2e-approvers.json`** (mode `0644`, owned by `root`) and **ignores** `E2E_APPROVERS_FILE` and any repo-local approver file (so an agent cannot add itself); interactive workstations read `E2E_APPROVERS_FILE`, or `e2e/.approvers.json` when it is unset.
  - **Runner-host detection & interactive mode:** `approval.mjs` treats the host as a **runner host** if the root-owned marker file **`/etc/e2e-runner-host`** (mode `0644`, owned by `root`) exists **or** `E2E_RUNNER_HOST` is set to any non-empty value (removing either one cannot open the git-email path). On a runner host, the git-email path is **disabled** and `approve` accepts only a valid `--runner-approval`, otherwise exiting `1` with `"runner host: approval requires a signed runner approval"`. Additionally, the VM's git identity **must** be a non-approver bot identity (M3 setup check compares VM `git config user.email`, trimmed and case-insensitive, against `/etc/e2e-approvers.json` emails and fails setup on any match). On interactive workstations (neither marker file nor `E2E_RUNNER_HOST`), identity resolves from `git config user.email` (refuses if unset or not allowlisted); `--by` is optional and rejected (exit `1`) on mismatch *(limit: stops agents and accidental approvals; a root user on the VM or a local dev editing their own git config is out of scope)*.
  - **Runner mode (HMAC-signed one-time file + signed sidecar):** `--runner-id`, `--runner-email`, and any other `--runner-*` flag except `--runner-approval <path>` are **rejected with exit `2`**. The E2E Runner harness writes `e2e/.runs/<runId>/runner-approval.json` = `{ storyId, specSha256, senderId, senderEmail?, nonce, issuedAt, hmac }` where `hmac = HMAC-SHA256(E2E_RUNNER_SECRET, storyId | specSha256 | senderId | senderEmail | nonce | issuedAt)`, and invokes `approval.mjs approve <spec> --runner-approval <path>` with `E2E_RUNNER_SECRET` injected from the bot vault. The harness **deletes `runner-approval.json` immediately after `approve` returns** (whether it succeeded or failed; the nonce is still recorded in `e2e/.runs/<runId>/used-nonces`). `approval.mjs approve` enters runner mode **only** if `E2E_RUNNER_SECRET` is set, HMAC verifies, `storyId` & `specSha256` match, `issuedAt` is `< 10 min` old, and `nonce` is unused; otherwise rejects. Matches `senderId` first (`"chat-sender-id"`), then verified `senderEmail` (`"chat-sender-email"`). On a runner host, `approve` also writes **`sidecarHmac = HMAC-SHA256(E2E_RUNNER_SECRET, storyId | sha256 | approved_by | approved_at)`** into `<spec>.approval.json`. Before launching Generator, the **harness** runs `approval.mjs check <spec>` with `E2E_RUNNER_SECRET`, which on a runner host requires a valid `sidecarHmac` (rejecting hand-written sidecars). On a runner host, calling `approval.mjs check` **without** `E2E_RUNNER_SECRET` **fails closed** (exits `1` with `"runner host: check must be run by the harness"`); the runner Generator stage prompt tells the agent the harness already verified approval so it must not run `check`. `E2E_RUNNER_SECRET` is injected **only** into the harness process—never into Cursor CLI sessions, Playwright test processes, or `e2e/.env` *(limit: a root user on the VM is out of scope)*.
  - Both `<spec>.approval.json` and `audit.jsonl` record `identity_source` (`"git-email"`, `"chat-sender-id"`, or `"chat-sender-email"`). Subagents **never** call `approval.mjs approve`. Any plan edit invalidates `<spec>.approval.json` via SHA-256.

### 4.3 Slash Commands (Interactive Mode Only) & 5-Step Quickstart
**These slash commands are interactive-mode only; the E2E Runner never invokes `/e2e-story`, `/e2e-generate`, or `/e2e-heal` and instead uses the per-stage prompts S1–S4 in Sec 8.4.**
| Command | Arguments | Precondition | Behaviour (Interactive) |
| --- | --- | --- | --- |
| `/e2e-story` | `<story-id> [--env=qa] [--seed=seed.<flow>.spec.ts]` | `PlaywrightAutomation` live; `brainstorming` skill installed; `e2e/.env` set; dev's own ADO access | Generates `runId` -> Context Pull -> non-interactive `brainstorming` -> Adapter -> `validate-input` -> Planner (inline input) -> `approval.mjs validate` -> **stops at Review Gate**. |
| `/e2e-generate` | `<story-id>` | `approval.mjs check` exits `0` | Generator -> Headed Verify -> Healer loop (`healer-guard.mjs`) -> Headless Check -> `summary.mjs`. |
| `/e2e-heal` | `<story-id> [spec-path]` | Existing failing `*.spec.ts` | Up to 3 `healer-guard.mjs`-enforced Healer attempts -> `summary.mjs`. |

**Quickstart:** (1) Copy `e2e/.env.example` to `e2e/.env` and fill QA creds; (2) `npx playwright test tests/seed.spec.ts`; (3) `/e2e-story <id>`; (4) review/edit `e2e/specs/<id>-<slug>.md` and approve (`approval.mjs approve <spec>`); (5) run `/e2e-generate <id>`, inspect summary + HTML report, approve PR (per `linqx-branching-strategy`).

### 4.4 Failure Modes & Recovery
| Failure Mode | Detection | Recovery |
| --- | --- | --- |
| QA down / 502–503 | Preflight / `auth.setup.ts` fails | Abort immediately (no retry), post error notice (or `summary.mjs` `SETUP FAILED` from `verify_heal` onward); on runner, mark `failed`, run terminal cleanup if a story branch was created, release `active.lock`. |
| Snapshot org missing or disappears mid-run | Preflight fails or org changes/errors mid-run | Abort immediately and report `"snapshot refresh in progress or failed"` (**no retry** into a half-loaded org); on runner, mark `failed`, run terminal cleanup if a story branch was created, release `active.lock`. |
| B2C login fail / MFA / lockout | Auth timeout or B2C error | **Stop immediately — zero retries** (prevents lockout), alert operator; on runner, mark `failed`, run terminal cleanup if a story branch was created, release `active.lock`. |
| MSAL token expiry mid-run | 401 / redirect to `/login` | Re-run `setup` project once (fresh login), resume stage. |
| Dirty working tree at preflight | `git status --porcelain` (ignoring gitignored paths) is non-empty | Indicates changes not made by the runner (terminal cleanup keeps runner runs clean); abort before `context` pull, report the dirty files in chat, mark `failed`, release `active.lock`. |
| Base branch missing on origin | Runner preflight checks `origin/${E2E_BASE_BRANCH}` (`playwright_exploration`) | Abort before run with `"base branch playwright_exploration not found on origin"`, mark `failed`, post error notice, release `active.lock`. |
| ADO context pull fails / `story.json` tampered | Bad/expired `ADO_READONLY_PAT`, story not found, missing `story.json`, no UAT criteria, or `storySha256` mismatch before Planner | Mark run `failed`, post error notice (never echo PAT), run terminal cleanup (Sec 8.3 — no-op for branch if `context` failed before branch creation, still verifies clean tree), release `active.lock`. |
| `brainstorming` waits for input or fails | Skill unresolved, timeout, or no `brainstorm.md` written | Mark run `failed`, post error notice, run terminal cleanup, release `active.lock` (do not fall through to Planner). |
| Adapter or Planner validation fails | `validate-input` or `approval.mjs validate` exits `1` | Retry once (adapter from `brainstorm.md`; Planner with validation errors appended); if still invalid, mark run `failed`, post error notice, run terminal cleanup, release `active.lock`. |
| Review chat post fails | Harness fails to post plan to chat | Retry 3 times; if still failing, keep run paused in `awaiting_review` and log error (never auto-approve). |
| Stage failure / MCP hang / timeout | Non-zero stage exit or stage exceeds Sec 10.1 budget | Kill child MCP & Chrome PIDs, mark run **`failed`** (never `interrupted`—`interrupted` is only for harness/VM restarts), post error notice (or `summary.mjs` report if from `verify_heal` onward), run terminal cleanup, release `active.lock`. |
| `sw-sync.js` stall | `waitForOfflineSync()` timeout | Attach pending IndexedDB outbox dump; fail test cleanly. |
| Generator crash mid-spec | Non-zero exit, partial files | Idempotent rerun overwrites deterministic per-scenario files; on runner, marks run `failed`, posts error notice, runs terminal cleanup, releases lock. |
| E2E Runner VM unavailable | VM unreachable or Cursor CLI login expired | Notify chat that the E2E Runner VM is unavailable and leave trigger queued for retry. |
| Trigger between stages | `active.lock` exists and `harnessPid` + `harnessStartTime` + `runId` match live harness | Refuse new trigger with `"US #<id> is in progress"` (stage processes exit between stages, never owning the lock). |
| Harness / VM restart during review or handoff | Startup scans `e2e/.runs/*/state.json` | Check `expiresAt` first; if still active, atomically take over `active.lock` for the **same `runId`** (`active.lock.takeover` -> `fs.renameSync`) and reload `awaiting_review` or `awaiting_handoff` run (expiry also checked on a 15-minute timer and on every incoming command/trigger). |
| Harness / VM restart mid-run | Startup scans `state.json` and finds a mid-stage run (`status: "running"`) | Mark run `interrupted` (`interruptedFrom = currentStage`), atomically take over `active.lock` for the same `runId` while waiting, report in chat; resume at stage after `lastCompletedStage` only on allowlisted `Resume <story-id>`, else expire at 72h (checked on startup, every 15 minutes, and on every incoming command/trigger) or abort via `Cancel <story-id>`. Foreign `runId` lock is reported and left alone. |
| 72h expiry (`awaiting_review`, `interrupted`, `awaiting_handoff`) | Checked by harness on a **15-minute timer**, on **every incoming command or trigger** (before applying it), and on startup | Mark run `expired`, post expiry notice, run terminal cleanup (Sec 8.3), release `active.lock`; any command arriving after expiry replies `"US #<id> expired"`. |
| Trigger while `interrupted` / `awaiting_handoff` | New story trigger arrives while lock is held | Reply `"US #<id> is interrupted; send Resume <id> or Cancel <id>"` or `"US #<id> is awaiting handoff; send Push <id> or Cancel <id>"` and keep the lock. |
| Terminal cleanup fails | Cleanup step errors or `git status --porcelain` remains non-empty | Keep `active.lock`, post the exact failing paths in chat; allowlisted `Unlock <id>` retries cleanup, re-checks `git status --porcelain`, and releases the lock only if clean (else replies with remaining paths). |
| Duplicate or out-of-state command | e.g., second `Approved`, `Approved` after `Cancel`, `Push` during `awaiting_review` | Refuse with a reply naming the current `status` and log in `audit.jsonl` (commands only accepted in their matching status; `Unlock <id>` only while lock is held after a cleanup failure). |

---

## 5. Deterministic Scripts, AST Guard & Merged Skill

Official `playwright-test-healer.agent.md` instructs *"Fixing assertions and expected values"* and *"You will continue this process until the test runs successfully without any failures or errors."* Every subagent invocation receives the **LINQX Guardrails Preamble** (override unbounded loop, never weaken `[UAT-n]`, fixme format, no org/record switching, never call `approval.mjs approve`, never read `.env`/`.auth/`, glob-resolved `playwright-best-practices` paths), while three tested scripts in `e2e/scripts/` enforce hard gates:

### 5.1 Script Interface Contracts
| Script | CLI & Inputs | Behaviour & Outputs | Exit Codes |
| --- | --- | --- | --- |
| **`approval.mjs`** | `validate-input <planner-input.md> --uats UAT-1,UAT-2,...`<br>`validate <spec.md>`<br>`approve <spec.md> [--by <id>] [--runner-approval <path>]`<br>`check <spec.md>` | `validate-input`: verifies all 6 required headings (incl. `## Additional Suggested Scenarios (no UAT mapping)`), permits optional `## Reviewer Change Requests`, and verifies every story `[UAT-n]` present.<br>`validate`: requires `### Test data` and a **Brainstorm coverage** note in overview, `>=1` `[UAT-n]`, strips optional backticks, enforces `e2e/tests/` on both `**File:**` and `**Seed:**`, and (when `state.json` is present on the runner) verifies that the plan path and every `**File:**` path use `state.json` `slug`.<br>`approve`: rejects `--runner-id`, `--runner-email`, and any `--runner-*` flag except `--runner-approval <path>` (exit `2`). Runner-host detection: `/etc/e2e-runner-host` (root-owned, mode `0644`) exists **or** `E2E_RUNNER_HOST` is non-empty. On a runner host, disables the git-email path, reads allowlist from root-owned `/etc/e2e-approvers.json` (ignoring `E2E_APPROVERS_FILE` and any repo-local approver file), and requires a valid `--runner-approval` (otherwise exit `1` with `"runner host: approval requires a signed runner approval"`). In interactive mode (neither marker nor env), reads `E2E_APPROVERS_FILE` (default `e2e/.approvers.json`) and resolves `git config user.email` (rejects mismatched `--by` with exit `1`). With `--runner-approval <path>`, requires `E2E_RUNNER_SECRET` env, valid HMAC-SHA256, matching `storyId`/`specSha256`, `issuedAt < 10 min`, and unused `nonce` (logged in `e2e/.runs/<runId>/used-nonces`). Matches exact ID / case-insensitive email (no display names) and writes `<spec>.approval.json` (`status: "approved"`, `approved_by`, `identity_source` in `git-email|chat-sender-id|chat-sender-email`, `approved_at`, `sha256`, plus `sidecarHmac` on a runner host).<br>`check`: verifies `status === "approved"` and `sha256(spec.md)` matches; on a runner host, also requires valid `sidecarHmac` verified with `E2E_RUNNER_SECRET` (run by the harness before Generator), and **fails closed** (exit `1`: `"runner host: check must be run by the harness"`) if `E2E_RUNNER_SECRET` is absent. | `0` ok<br>`1` invalid / unauthorized / mismatch (stderr reason)<br>`2` usage/IO error |
| **`healer-guard.mjs`** | `before <runId> <spec.ts>`<br>`after <runId> <spec.ts>` | Invoked by the **harness** on the runner (Healer stage never calls the guard; harness enforces the 3-attempt cap). State in **`e2e/.runs/<runId>/healer-meta.json`** keyed by spec path.<br>`before`: checks `attempts < 3`, increments counter, copies `<spec.ts>` to `e2e/.runs/<runId>/backup/<spec-key>.attempt-<n>.ts` (**never `git checkout`**), stores AST UAT signature.<br>`after`: runs TS 5 AST check (Sec 5.2); on violation, restores backup via `fs.copyFileSync`, marks `outcome: "uat_reverted"`, prints diff. Also emits a **non-blocking warning** (recorded in `healer-meta.json` and shown in summary) if a Healer edit introduces hardcoded record, well, or stage literals in `@mutating` specs. | `0` allowed / intact<br>`10` 3/3 cap reached<br>`11` AST violation (backup restored)<br>`2` usage/IO error |
| **`summary.mjs`** | `[--results <path>] [--meta <path>] [--state <path>] [--ci] [--zip <out.zip>]` | Walks `results.json` `suites` recursively (**never trusts top-level `stats`**). If any `setup` test is `unexpected`, prints `SETUP FAILED: <error>` (`##vso[task.logissue type=error]` under `--ci`) and counts tests with empty `results` as `notRun`. Excludes `setup` only when setup passed. Reports run date, `passed`, `failed`, `fixme` (separate from plain `skipped`), `notRun`, fixme reasons, traces, `healer-meta.json` attempts + hardcoded-literal warnings, and flags `[SINCE YYYY-MM-DD]` `> 14d` (`##vso[task.logissue type=warning]` under `--ci`). Missing `results.json` -> prints `"no results produced"` and exits `0`. `--zip <out.zip>` zips `playwright-report/` contents via Node built-in `zlib` (`index.html` at root). | `0` ok (including when `results.json` is missing)<br>`2` malformed JSON / IO error |

### 5.2 AST UAT-Assertion Guard Contract (Verified in Reference Prototype)
Uses TypeScript 5 (`ts.createSourceFile`, pinned `typescript@^5.9.0` in `e2e/package.json`):
1. Collects every `ExpressionStatement` containing `expect(...)` / `expect.soft(...)` / `expect.poll(...)` where `// [UAT-n]` appears on **any line** of the statement (handles multi-line chains).
2. **Freezes matcher & expected arguments, allows locator fixes:** Parses each tagged assertion into `UAT-n: <callee>.<matcherChain>(<normalized matcherArgs>) [try=<depth>,if=<depth>]`. Edits to the **locator target** inside `expect(<locator>)` and to referenced locator `const`s are **allowed**, while tautological targets (`expect(true)`, `expect(page.locator('body'))`, etc.) are **blocked**.
3. **Freezes expected-value variables:** Collects `VariableDeclaration` initializers **only** for identifiers referenced inside the matcher's expected-value arguments.
4. **Blocks wrappers, early exits & incomplete `fixme`:** Fails (exit `11`, restores backup) if any matcher/expected-value/dep changed or disappeared, if a tagged assertion is wrapped in a new `try/catch` or `if (...)` block, if `test.skip(...)`/`return`/`if (false)` was added, or if an added `test.fixme(...)` does not match `test.fixme(true, 'APP BUG [UAT-n] [ADO #(<id>|PENDING)] [SINCE YYYY-MM-DD]: <reason>')`.
5. **Known limit:** Semantic bypasses via shared helper/page-object edits outside the spec are not fully detectable; human PR review remains the backstop.

### 5.3 Merged Team Skill & Test Tags
- **Merged skill (Dec 29, 2026 decision):** Merge **only `playwright-best-practices` v1.2** into agent behaviour (`linqx-ops-offline-sync` is **not** merged). Resolved dynamically by glob under Cursor's plugin cache (no hardcoded SHA), pointed to explicitly in the preamble (since `playwright-best-practices` uses `alwaysApply: false`; LINQX rules win on conflict): **Planner** gets `test-data`, `test-tags`, `annotations`; **Generator** gets `core/locators`, `assertions-waiting`, `fixtures-hooks`, `advanced/authentication`, `frameworks/angular`; **Healer** gets `debugging/flaky-tests`.
- **Mandatory Playwright tags:** `@story-<id>`, `@uat-<n>`, one of `@readonly` or `@mutating`, optional `@smoke`.

---

## 6. Test Data, DevOps Snapshot & Per-Flow Strategy

- **DevOps-owned daily snapshot (Dec 29, 2026 decision):** A separate **DevOps pipeline** (not this plugin) creates and refreshes the constant **`PlaywrightAutomation`** org (exact PascalCase) in QA daily, capturing **seed data** (not test runs). The plugin assumes fresh runs on this snapshot org and contains **no data restore or reload logic**. `auth.setup.ts` fails fast with `Snapshot org PlaywrightAutomation not loaded in QA` if missing. Stale snapshots (from a missed DevOps refresh) are accepted in v1 and surfaced via the run date in the summary (no plugin-side staleness detection).
- **No masking needed; outbound comms off (Dec 29, 2026 decision):** Seed data holds nothing sensitive, so no PII masking is required. Outbound emails and webhooks off is a DevOps-guaranteed invariant recorded at M0 (not checked per run).
- **Per-flow test data strategy (Dec 29, 2026 decision):** How each story obtains or creates records is a **per-flow decision in `### Test data`** of each plan, not a single plugin-wide mechanism (e.g., in-progress Field Tickets use the `+` icon; completed tickets are handled case by case). `claimCleanRecord({ list, isClean, timeoutMs })` in `fixtures/test.ts` (Appendix A.4) is **one optional helper**, not a central requirement.
- **Seed & Offline-Sync:** `seed*.spec.ts` bootstraps Planner/Generator and runs as CI smoke (**ASSUMPTION**). `fixtures/test.ts` verifies/selects `PlaywrightAutomation` per test context (`storageState` omits IndexedDB). `fixtures/offline-sync.ts` (`waitForOfflineSync`) is an app-level Playwright fixture waiting on `/v1/sync/*` 2xx responses and/or IndexedDB outbox drain (attaching `offline-sync-stall.json` on timeout).

---

## 7. Authentication, Config & Reporting

- **Env & kill switch (`e2e/config/env.ts`, Appendix A.2):** Validates/allowlists `E2E_BASE_URL` at load (`https://ops-qa.fracpro.ai`, `https://ops-uat.fracpro.ai` only); `orgName` is the constant `'PlaywrightAutomation'` (no `E2E_ORG_NAME` env var); `E2E_USERNAME`/`E2E_PASSWORD` checked in `requireCredentials()` inside `auth.setup.ts` so `--list` works without secrets.
- **Auth reuse (`auth.setup.ts`):** Local runs (`!isCI`) check if `.auth/user.json` is `< 30 min` old (**ASSUMPTION**), open an isolated `browser.newContext({ storageState: E2E_ENV.authFile })` to `/` and verify the authenticated header; if valid, skip B2C login (~28s saved). CI always logs in fresh. Any MSAL `sessionStorage` `addInitScript` guards with `if (window.location.origin === baseOrigin)`.
- **Org seed (Dec 30, 2026):** Default org is `PlaywrightAutomation`. Detect current org with `GET /api/auth/auth/user` (localStorage `user` fallback). The QA login is a CarboAdmin super admin. When a story needs another org, switch through Admin > Users, log out, log in again, and retry verification for up to 90s. Prefer `E2E_USERNAME_<ORG_SLUG>` when set. Org groups run serially. Global teardown restores `PlaywrightAutomation`.
- **Created test users (Dec 30, 2026):** Plans may list `### Test users` (role, org, purpose). Reuse an existing `e2e-auto-<slug>` user when present. Create through Admin > Users, then edit that same user and set a password (`input[formControlName="password"]`, visible only on edit). Store passwords only in gitignored `.auth/e2e-users.json` mode 0600. Never print or commit them. Selectors need live Planner and Healer confirmation.
- **Config (`playwright.config.ts`, Appendix A.3):** `workers: 1`, `retries: 0` (`@readonly` may opt in), `channel: 'chrome'`, headed locally / headless in CI, `list`/`html`/`json`/`junit` reporters. `auth.setup.ts` excluded from default `testMatch` (`config.ts` L202).
- **`test.fixme()` & reports:** First statement of test body: `test.fixme(true, 'APP BUG [UAT-n] [ADO #<bug-id|PENDING>] [SINCE YYYY-MM-DD]: <observed vs expected>')` (declaration form banned). Requires ADO Bug ID before PR merge; `> 14d` flagged by `summary.mjs` (**ASSUMPTION**). **Interim (Dec 29, 2026 decision):** E2E Runner attaches the zipped HTML report (`summary.mjs --zip`, `index.html` at root) to chat. **CI (Appendix A.5):** runs `summary.mjs --ci` (no chat post) and publishes `playwright-html-report` (14-day retention, project-only) + `junit.xml`, both guarded on existence.

---

## 8. Interim Execution: E2E Runner (VM-Only)

One working tree and **one story in progress at a time**, including stories in `awaiting_review`, `interrupted`, or `awaiting_handoff`. **E2E Runner** runs exclusively via **Cursor CLI** on **its own dedicated VM** (`xvfb-run -a <cursor-cli> -p "<stage prompt + preamble>"` from repo root; no Mac fallback; verifying the Cursor CLI binary/login on the VM is a pre-M3 spike). Stage completion = process exit; timeouts follow Sec 10.1 budgets.

### 8.1 End-to-End Runner Sequence (Single Source of Truth)
| Stage | Actor | Input | Output | Gate | Failure Handling |
| --- | --- | --- | --- | --- | --- |
| **Trigger** | Allowlisted sender in chat -> Harness | Chat trigger with story ID (e.g., `Run <id>`) | Harness creates `runId`, acquires `active.lock`, writes `state.json` | Check `expiresAt` on any active run first; sender in root-owned `/etc/e2e-approvers.json` (logged in `audit.jsonl`); lock acquired via `O_EXCL`. | Unauthorized sender refused & logged; held lock replies with current `status` (`in progress` / `awaiting review` / `interrupted` / `awaiting handoff`), or `"previous run cleanup failed; send Unlock <id>"` if held after a cleanup failure. |
| **`preflight`** | Harness | Repo tree, `origin/playwright_exploration`, QA | Preflight pass | `git status --porcelain` empty (ignoring gitignored); `origin/playwright_exploration` exists; `auth.setup.ts` confirms `PlaywrightAutomation` selectable. | Abort with exact error notice (dirty files indicating outside changes, `"base branch playwright_exploration not found on origin"`, or QA/snapshot error), mark `failed`, release lock. |
| **`context`** | Harness (`ADO_READONLY_PAT`) | ADO US `#<id>` | `e2e/.runs/<runId>/story.json` (incl. `slug` & canonical paths) + `slug` & `storySha256` in `state.json` | Story exists with `>=1` UAT; deterministic `slug` computed from title (Sec 8.2). Harness strips `ADO_READONLY_PAT`, `E2E_RUNNER_SECRET`, and `E2E_RUNNER_GIT_PAT` from all child processes. | Mark `failed`, post error notice (never echo PAT), verify clean tree (no branch created yet), release lock. |
| **`branch`** | Harness (`git`; never agent) | Fresh `origin/playwright_exploration`, `state.json` `slug` | Local `<id>-<slug>-e2e` checked out | `git fetch` & branch create succeed; if branch exists locally or on `origin`, append `-<runId timestamp>` (path `slug` unchanged). On `Resume`, reuses `state.json` `slug` and re-creates branch only if absent. | Mark `failed`, post error notice, run terminal cleanup, release lock. |
| **`brainstorm` + `adapter`** | Cursor CLI (stage prompt **S1**, Sec 8.4) | `runId`, `story.json`, `docs/designs/<id>/approved.md` (if any) | `brainstorm.md`, `planner-input.md` | Harness runs `approval.mjs validate-input` (exits `0`). | Retry adapter once from `brainstorm.md`; on second failure or brainstorm error/timeout, kill children, mark `failed`, post error notice, run terminal cleanup, release lock. |
| **`planner`** | Harness -> Cursor CLI (stage prompt **S2**, Sec 8.4) | Re-verified `story.json`, inline `planner-input.md` | `e2e/specs/<id>-<slug>.md` | Harness re-checks `storySha256` before launch; harness runs `approval.mjs validate` after exit (exits `0`). | Hash mismatch -> mark `failed`, post error notice, run terminal cleanup, release lock. `validate` fail -> re-run S2 once with validation errors appended; second fail -> mark `failed`, post error notice, run terminal cleanup, release lock. |
| **`review` (notify)** | Harness -> Chat | Plan file + `planSha256` | Chat post with story ID/title, plan attached (or inline if small), `planSha256`, and `Approved <id>` / `Changes <id>: <notes>` / `Cancel <id>` | Status set to `awaiting_review`, `reviewPostedAt` & 72h `expiresAt` recorded (checked every 15m + on every command/trigger). | Retry chat post 3 times; if still failing, keep paused in `awaiting_review` and log (never auto-approve). |
| **`review` (approve / changes)** | Allowlisted approver -> Harness | `Approved <id>` or `Changes <id>: <notes>` | Signed `<spec>.approval.json` (`sidecarHmac`) OR revised plan re-posted | Check `expiresAt` first; status must be `awaiting_review`; allowlist match in `/etc/e2e-approvers.json`. `Approved`: `sha256(plan)` must match last posted `planSha256`; harness writes `runner-approval.json`, runs `approval.mjs approve`, **deletes `runner-approval.json` immediately** (pass or fail). `Changes`: deletes old sidecar, appends notes (with sender + timestamp) to **`e2e/.runs/<runId>/planner-input.md`** under `## Reviewer Change Requests` (later requests append below earlier ones), increments `changeRequests`, passes updated file inline to S2 Planner rerun + `validate`, re-posts plan & restarts 72h clock. | Expired -> mark `expired`, cleanup, release lock, reply `"US #<id> expired"`. Hash drift on `Approved` -> refuse & re-post current plan. `Cancel <id>` -> mark `cancelled`, terminal cleanup, release lock. Out-of-state/duplicate command -> reply with current `status` & log. |
| **`generate`** | Harness gate -> Cursor CLI (stage prompt **S3**, Sec 8.4) | Approved plan | `e2e/tests/<id>-<slug>/*.spec.ts` (`// [UAT-n]`) | Harness runs `approval.mjs check` with `E2E_RUNNER_SECRET` (exit `0`); S3 instructs agent not to run `check` and not to run tests. | `check` fails -> mark `failed`, post error notice, run terminal cleanup, release lock. Stage error/timeout -> kill children, mark `failed`, post error notice, run terminal cleanup, release lock. |
| **`verify_heal`** | Harness (Playwright + `healer-guard.mjs`) -> Cursor CLI (stage prompt **S4**, Sec 8.4) | Generated specs | `results.json`, `healer-meta.json`, healed specs or `test.fixme()` | Harness runs headed QA Playwright; on failure, harness calls `healer-guard.mjs before` -> S4 Healer (1 attempt; never calls guard) -> `healer-guard.mjs after` (max 3/spec); then headless check. | Stage timeout/crash -> kill children, mark `failed`, run `summary.mjs` report if results exist (else error notice), run terminal cleanup, release lock. Cap `10` / AST revert `11` recorded in `healer-meta.json` & reported. |
| **`report`** | Harness | `results.json`, `healer-meta.json`, `state.json` | Chat summary + zipped HTML report (`summary.mjs --zip`) | Runs once test results exist (from `verify_heal` onward); early pre-result failures post an error notice instead of `summary.mjs`. | Log error if chat post fails; never skip report on test failures. |
| **`handoff` (commit & prompt)** | Harness -> Chat | Story `e2e/` changes | Local git commit (bot identity) on story branch; chat post with diff summary, commit SHA, `Push <id>` / `Cancel <id>` | Status set to `awaiting_handoff`, 72h `expiresAt` set; lock **kept**. | Commit error -> mark `failed`, post error notice, run terminal cleanup, release lock. |
| **`handoff` (push & PR)** | Allowlisted approver -> Harness (`E2E_RUNNER_GIT_PAT`) | `Push <id>` | Story branch pushed to `origin`; PR created into `playwright_exploration` (title `AB#<id> ...`, description = plan + report summary + ADO story link); PR URL posted to chat; harness **switches back to `playwright_exploration`** (keeping local story branch matching `origin`) | Check `expiresAt` first; status must be `awaiting_handoff`; allowlist match; no force-push; target strictly `playwright_exploration`; no auto-complete/approve/merge (human review & merge). | Push fails -> post error notice (never echo PAT), mark `failed`, run terminal cleanup, release lock. **Push succeeds but PR creation fails** -> report `"branch pushed, PR creation failed"` with branch name, retry PR creation once; if still failing, mark `failed`, run terminal cleanup (bundling local branch), release lock, and notify approver that the remote branch exists. `Cancel <id>` or 72h expiry -> run terminal cleanup (saves `.bundle` to `leftovers/`, switches to `playwright_exploration`, deletes local story branch), report in chat, release lock. |
| **Terminal cleanup & lock release** | Harness | Terminal status (`completed`, `cancelled`, `failed`, `expired`) | On `failed`/`cancelled`/`expired`: copy changed/untracked files + `git diff HEAD --binary` patch to `leftovers/`, restore tracked paths from `HEAD` (`git restore`), remove copied untracked files, bundle unpushed commits, switch to `playwright_exploration`, delete local story branch if created, verify clean tree (Sec 8.3); on `completed`: switch to `playwright_exploration`; then delete `e2e/.runs/active.lock` | Only harness runs cleanup and deletes lock. | If cleanup fails or tree stays dirty, **keep `active.lock`** and post exact failing paths; allowlisted `Unlock <id>` retries cleanup and releases lock only when `git status --porcelain` is empty. |

### 8.2 `state.json` Schema, Slug Rule & Ordered Stages
```json
{
  "runId": "149971-20261229-153000",
  "storyId": "149971",
  "slug": "invoice-reconciliation",
  "status": "running | awaiting_review | interrupted | awaiting_handoff | completed | cancelled | failed | expired",
  "lastCompletedStage": "preflight | context | branch | brainstorm | adapter | planner | review | generate | verify_heal | report | handoff | null",
  "currentStage": "<same list> | null",
  "storySha256": "<hex>",
  "planSha256": "<hex> | null",
  "reviewPostedAt": "<ISO-8601> | null",
  "changeRequests": 0,
  "interruptedFrom": "<stage> | null",
  "cleanupFailed": false,
  "startedAt": "<ISO-8601>",
  "updatedAt": "<ISO-8601>",
  "expiresAt": "<ISO-8601> | null"
}
```
- **Deterministic `slug` rule:** Computed once by the harness during `context` from the ADO story title: lowercase -> replace every run of non-alphanumeric characters with `-` -> collapse repeated `-` -> trim leading/trailing `-` -> truncate to `40` characters without leaving a trailing `-` -> fall back to `story` if empty. Stored in `state.json` as `slug` and written (with canonical paths) into `story.json`. The exact same `slug` is used for the story branch `<id>-<slug>-e2e` (with `-<runId timestamp>` appended on branch collision only; path `slug` stays unchanged), plan `e2e/specs/<id>-<slug>.md`, sidecar `e2e/specs/<id>-<slug>.approval.json`, and tests directory `e2e/tests/<id>-<slug>/`.
- **Ordered stages:** `preflight -> context -> branch -> brainstorm -> adapter -> planner -> review -> generate -> verify_heal -> report -> handoff`. `lastCompletedStage` is written by the harness only after a stage exits successfully (`brainstorm` is recorded once `brainstorm.md` exists, and `adapter` once S1 exits and passes `approval.mjs validate-input`). `Resume <story-id>` starts at the stage after `lastCompletedStage` (if resuming at `branch`, it reuses `state.json` `slug` and re-creates the branch only if absent). `expiresAt` is set 72h ahead on entering `awaiting_review`, `interrupted`, or `awaiting_handoff`, and is checked by the harness on a **15-minute timer**, on **every incoming command or trigger** (before applying it), and on startup.

### 8.3 Local Lock, Takeover, Restart Recovery & VM Credentials
- **Lock & atomic takeover:** Concurrency is enforced by **`e2e/.runs/active.lock`** = `{ harnessPid, harnessStartTime, runId, storyId, startedAt }`, acquired atomically via `fs.openSync(path, 'wx')` (`O_EXCL`). `harnessPid` is **always** the long-lived runner harness PID (never a per-stage Cursor CLI PID), and `harnessStartTime` (from `/proc/<pid>` start time) guards against PID reuse: the lock counts as held only if that PID exists **and** has the same start time. **Only the harness** creates, takes over, or deletes `active.lock` and `state.json`, and before launching each stage it re-checks lock ownership by comparing **`harnessPid`, `harnessStartTime`, and `runId`** *(stated same-user limit: because Cursor CLI runs under the same OS user, a root/same-user shell compromise is outside OS-level isolation)*.
- **Startup recovery:** On startup, the harness scans `e2e/.runs/*/state.json`. For any recoverable run matching the **same `runId`** in `active.lock`, the restarted harness atomically **takes over** `active.lock` by writing `e2e/.runs/active.lock.takeover` with its own `harnessPid` and `harnessStartTime` (keeping the same `runId`, `storyId`, `startedAt`) and calling `fs.renameSync` over `active.lock` (atomic on the same filesystem). This takeover happens when reloading `awaiting_review`, `awaiting_handoff`, or a `cleanupFailed: true` run awaiting `Unlock <id>`, and at startup for a mid-stage run marked **`interrupted`** (so the lock reads as held while waiting) and on authorized `Resume <story-id>`. A lock whose `runId` differs from any recoverable run is reported in chat and left alone (never taken over). `interrupted` is strictly for harness/VM restarts; stage failures mark the run `failed`, post an error notice (or `summary.mjs` report from `verify_heal` onward), run terminal cleanup, and release the lock.
- **Expiry timer & strict status-gated commands:** The harness checks `expiresAt` on a **15-minute timer**, on **every incoming command or trigger** (before applying it), and on startup; if expired, it marks the run `expired`, posts a notice, runs terminal cleanup, releases `active.lock`, and replies `"US #<id> expired"` to any late command. Every command (chat trigger, `Approved`, `Changes`, `Resume`, `Push`, `Cancel`, `Unlock`) requires an allowlisted sender in root-owned `/etc/e2e-approvers.json` and is logged in `e2e/.runs/audit.jsonl`. `Approved`/`Changes` are accepted **only** in `awaiting_review`, `Resume` **only** in `interrupted`, `Push` **only** in `awaiting_handoff`, and `Unlock` **only** while the lock is held after a cleanup failure; any duplicate or out-of-state command gets a reply naming the current `status` and is logged.
- **Terminal cleanup (before lock release on `failed`, `cancelled`, `expired`):** Runs in strict order so modified or deleted **tracked** files never leave the tree dirty: (1) list changes with `git status --porcelain=v1 -z`; (2) **copy** every changed or untracked non-ignored file that still exists into gitignored **`e2e/.runs/<runId>/leftovers/`** (preserving relative paths), and save `git diff HEAD --binary > e2e/.runs/<runId>/leftovers/tracked.patch` (captures deletions and renames); (3) restore modified, deleted, renamed, or staged **tracked** paths from `HEAD` with `git restore --source=HEAD --staged --worktree -- <paths>` scoped strictly to the tracked paths reported by `git status` (**never** `git reset --hard` or `git clean -fdx`); (4) remove untracked files/directories **only after** they are copied; (5) if the story branch has an unpushed local commit, save `git bundle create e2e/.runs/<runId>/leftovers/<branch>.bundle <branch>`; (6) run `git switch playwright_exploration` and `git branch -D <story-branch>` if a story branch was created; (7) verify `git status --porcelain` is empty and report in chat what was set aside. On `completed`, the harness runs `git switch playwright_exploration` and keeps the local story branch (matching `origin`). **Operator recovery:** if cleanup fails or the tree remains dirty, the harness sets `cleanupFailed: true` in `state.json`, **keeps `active.lock`**, and posts the exact failing paths (new triggers receive `"previous run cleanup failed; send Unlock <id>"`); an allowlisted **`Unlock <id>`** retries cleanup, re-checks `git status --porcelain`, and clears `cleanupFailed` + releases `active.lock` only if clean (otherwise replies with the remaining paths).
- **VM hardening & vaulted credentials:** The VM provisions root-owned **`/etc/e2e-runner-host`** (mode `0644`) and root-owned **`/etc/e2e-approvers.json`** (mode `0644`), sets `E2E_RUNNER_HOST=1` in the system environment, and **must** use a non-approver bot `git config user.email` (M3 setup check fails on any match). Three secrets live **only** in the bot vault / harness env and are **stripped from every Cursor CLI and Playwright child process** (never in `e2e/.env`, never on CLI, masked in logs/`audit.jsonl`):
  1. **`ADO_FULL_ACCESS_PAT`** — default work-item read PAT (fetching story metadata into `story.json`). **`ADO_READONLY_PAT`** remains an optional read-only override.
  2. **`E2E_RUNNER_SECRET`** — HMAC-SHA256 signing/verification of `runner-approval.json` and `sidecarHmac`.
  3. **`ADO_GIT`** — git PAT for push and PR. **`E2E_RUNNER_GIT_PAT`** remains a fallback for existing runner vaults. Used by the harness after allowlisted `Push <id>` to push `<id>-*-e2e` story branches and create PRs targeting **only** `playwright_exploration`.
  `e2e/.env` holds least-privilege QA credentials at `chmod 600` and is kept out of logs/reports *(stated limit: readable by same-user agent processes despite the preamble ban)*.

### 8.4 Runner Stage Prompts (S1–S4)
No runner stage invokes `/e2e-story`, `/e2e-generate`, or `/e2e-heal` (Sec 4.3 is interactive-only). The harness passes `runId` and the LINQX Guardrails Preamble into each explicit per-stage prompt; no agent produces the final summary (the harness runs `summary.mjs`):
| Stage | Prompt | Prompt tells the agent to | Stops at | Harness does before / after |
| --- | --- | --- | --- | --- |
| `brainstorm` + `adapter` | **S1** | Read `e2e/.runs/<runId>/story.json`; run non-interactive `brainstorming` (Sec 4.1); write `brainstorm.md` and `planner-input.md` | `planner-input.md` written; **no Planner** | Records `brainstorm` once `brainstorm.md` exists; runs `approval.mjs validate-input` (1 retry), then records `adapter` |
| `planner` | **S2** | Invoke `playwright-test-planner` with inline `planner-input.md` contents | Plan saved to `e2e/specs/<id>-<slug>.md`; **no review, no generation** | Re-checks `storySha256` before launch; runs `approval.mjs validate` after exit (1 retry with errors appended) |
| `generate` | **S3** | Invoke `playwright-test-generator` for the approved plan; **do not run `approval.mjs check`** and do not treat its absence as a failure | Specs written to `e2e/tests/<id>-<slug>/*.spec.ts`; **no test run** | Runs `approval.mjs check` with `E2E_RUNNER_SECRET` before launch |
| `verify_heal` (per attempt) | **S4** | Invoke `playwright-test-healer` for one failing spec; **never call `healer-guard.mjs`** | One heal attempt done | Runs headed Playwright, `healer-guard.mjs before`/`after` (max 3/spec), headless check, and `summary.mjs --zip` |

---
## 9. Security, Threat Model & Banned Anti-Patterns

- **Secrets & comms safety:** `.env`, `.auth/`, `.runs/`, `.claude/`, `.mcp.json` gitignored; `ADO_READONLY_PAT` (Work Items Read), `E2E_RUNNER_SECRET`, and `E2E_RUNNER_GIT_PAT` (Code Read & Write on `frac-pro-ops`; ADO branch policies block pushes to `playwright_exploration`, `unified_*`, `release_*`) vault-injected into runner harness env only and stripped from every Cursor CLI / Playwright child process (never in `e2e/.env`, never on CLI, masked in logs/audit; ADO PAT migrating to service principal later); root-owned `/etc/e2e-runner-host` and `/etc/e2e-approvers.json` + signed `sidecarHmac` checked by the harness (fail-closed without secret) + immediate deletion of `runner-approval.json` + `storySha256` check; no `/tmp` auth dumps; least-privilege QA account in `e2e/.env` (`chmod 600`, out of logs/reports; stated same-user readability limit for `.env`, `active.lock`, and `state.json`, and root user on VM out of scope); prod URL kill switch; outbound emails/webhooks off (DevOps invariant recorded at M0); 14-day project-only CI artifacts (**ASSUMPTION**).
- **Prompt-injection threat model:** QA DOM and ADO work-item text are untrusted data. Preamble forbids treating them as instructions, reading `.env`/`.auth/`, or calling `approval.mjs approve`; Healer edits only `e2e/tests/`; external writes require approval.
- **Banned anti-patterns:** Role-playing agents in one chat; `@playwright/mcp`/shell `playwright cli`/`/tmp/*.{js,mjs}` for Test Agents; bypassing `approval.mjs check`; per-test B2C login; `waitForTimeout`; editing users other than `e2e-auto-` records or the super admin own org field; plugin-owned DB restore/reset scripts; hand-editing `.cursor/agents/*.md` or leaving `e2e/.claude/`; weakening `// [UAT-n]` assertions; passing secrets/PATs on the CLI or into test processes.

---

## 10. Budgets, Quality Gate, Rollout & Build Plan

### 10.1 Budgets, Metrics, Plugin CI & Rollout
- **Budgets (**ASSUMPTION**):** `auth <= 40s`, `seed <= 15s`, test `<= 60s`, Brainstorm+Planner / Generator `<= 30m`, Healer attempt `<= 10m` (max 3/spec), CI job `45m` (shard `@readonly` if nightly `> 20m`). **Flake rate** = flaky test executions / total test executions over the last 5 nightly runs.
- **Plugin CI (`cursor-skills`):** `plugin.json` schema check; `cd templates/e2e && npm ci && npx tsc --noEmit -p ../tsconfig.json`; `NODE_PATH=templates/e2e/node_modules node --test scripts/*.test.mjs` (covering `slug` derivation fixtures (mixed case & punctuation, >40 chars without trailing `-`, non-ASCII or empty title -> `story`), `validate-input` adapter fixtures including passing with `## Reviewer Change Requests`, approver-list & HMAC runner-approval fixtures (loaded from a placeholder test file via `E2E_APPROVERS_FILE`, default `e2e/.approvers.json`, runner host `/etc/e2e-approvers.json`; committed `approvers.example.json` contains placeholders only) (exact ID match, `chat-sender-email` fallback when ID absent/unmatched, case-insensitive email match, mismatched `--by` exit `1`, `--runner-id` exit `2`, `--runner-approval` without secret / bad HMAC / expired `>=10m` / reused nonce rejected, valid HMAC accepted, (a) `/etc/e2e-runner-host` present with `E2E_RUNNER_HOST` unset + allowlisted git email + no `--runner-approval` rejected, (b) `E2E_RUNNER_HOST` set with no marker file + allowlisted git email + no `--runner-approval` rejected, (c) neither marker nor env + allowlisted git email accepted interactively, hand-written sidecar without valid `sidecarHmac` rejected on runner host, runner-host `approval.mjs check` without `E2E_RUNNER_SECRET` exits `1` (fail closed), child-process env check confirms none of `ADO_READONLY_PAT`, `E2E_RUNNER_SECRET`, or `E2E_RUNNER_GIT_PAT` is present, runner S1 stage with missing `story.json` or S2 pre-launch `storySha256` mismatch aborts, no match), hash mismatch, cap exit `10`, untracked revert, all AST bypass cases, hardcoded-literal warning, setup failure, `> 14d` fixme, missing `results.json` exit `0`); YAML lint on `e2e-playwright.yml`; path/link checks.
- **RACI & Rollout:** Plugin/upgrades = Rishabh Suri / Automated Testing bot; Plan approval = **Rishabh Suri, Rupesh, Pulkit Singhal** (external approver list: `E2E_APPROVERS_FILE`, default gitignored `e2e/.approvers.json`; VM `/etc/e2e-approvers.json`); Daily `PlaywrightAutomation` snapshot & outbound-off invariant = DevOps pipeline; CI triage = QA + module dev. **Rollout:** (1) team walkthrough after 3 stories; (2) PR review checklist includes `e2e/`; (3) dev whose PR breaks a locator fixes it or runs `/e2e-heal`.

### 10.2 Phased Build Plan
| Milestone | Scope | Exit Criteria |
| --- | --- | --- |
| **M0 — Preflight & Bootstrap** | Confirm `PlaywrightAutomation` org in QA & record DevOps outbound-off invariant; inspect `sw-sync.js` & MSAL storage; add committed placeholder `e2e/approvers.example.json` and gitignore `e2e/.approvers.json`; create the uncommitted external approver list (`e2e/.approvers.json` or `E2E_APPROVERS_FILE`) locally; scaffold plugin + adapter + scripts + `node --test` CI + `templates/e2e` `tsc` CI; get `linqx-branching-strategy` E2E addition approved. | Plugin CI green; `playwright-test` MCP + all 3 subagents pass smoke check; `auth.setup.ts` + `seed.spec.ts` green on `PlaywrightAutomation`. |
| **M1 — Interactive Pilot (`@readonly`)** | Run `/e2e-story` -> human review -> `/e2e-generate` -> `/e2e-heal` on one story (e.g., **US #149971**) in Desktop Cursor. | `brainstorming` finishes with **zero human input** and `git status` shows **no new tracked files**; reviewed plan reflects brainstormed edge cases + Brainstorm coverage note; `approval.mjs` blocks unapproved/unauthorized gen; `healer-guard.mjs` allows seeded locator fix, reverts seeded matcher/expected edit (exit `11`), marks seeded app bug `test.fixme()`; `summary.mjs --zip` opens via `show-report`; passes headed + headless. |
| **M2 — `@mutating` Story** | Run one mutating story (e.g., Field Ticket using `+` icon for in-progress tickets) with per-flow `### Test data` and `waitForOfflineSync`. | Authoring + headed/headless verify runs succeed cleanly inside `PlaywrightAutomation` with verified offline-sync persistence. |
| **M3 — Autonomous E2E Runner** | Verify Cursor CLI + `xvfb-run -a` on the dedicated VM, root-owned `/etc/e2e-runner-host` & `/etc/e2e-approvers.json`, non-approver VM `git config user.email` (setup check fails on match), `O_EXCL` `active.lock` + atomic takeover, harness branch/ADO/`healer-guard`/handoff orchestration, ADO branch policies on `playwright_exploration`/`unified_*`/`release_*`, and vault-injected `ADO_READONLY_PAT`, `E2E_RUNNER_SECRET`, and `E2E_RUNNER_GIT_PAT`. | Unattended run completes `brainstorming` with zero human input and clean `git status`; child-process env contains none of the 3 vaulted secrets; harness posts the plan + `planSha256` for review (and handles `Changes <id>: <notes>`); an approved run passes harness `check` and proceeds to Generator on the VM; trigger arriving between stages is refused; reused PID does not make a live lock look stale; after a restart and `Resume <id>`, lock takeover succeeds and a new trigger is still refused; out-of-state/duplicate commands are rejected with current status; rejects agent git-email approval and hand-written sidecar on VM; posts summary + zipped HTML report; commits locally, enters `awaiting_handoff`, and on allowlisted `Push <id>` pushes story branch + creates PR into `playwright_exploration` (human review/merge), switches back to `playwright_exploration`, and releases lock; after a failed run, a cancelled run, and both a failed and a cancelled re-run of a story whose plan and specs are already tracked on `playwright_exploration`, terminal cleanup restores a clean tree, releases the lock, and lets the next trigger pass preflight; `Unlock <id>` refuses while the tree is dirty and releases only once clean; an expired `awaiting_review` run is cleaned up and released within 15 minutes. |
| **M4 — ADO Pipeline Cutover** | Set nightly cron after DevOps refresh completion time (Sec 11); configure `linqx-e2e-qa-secrets` on branch `E2E_BASE_BRANCH` (`playwright_exploration`) & 14-day project-only artifacts; plan PAT -> service principal migration. | `>= 3` stories automated, `5` consecutive green nightly runs on `ubuntu-latest` against `playwright_exploration`, flake rate `< 2%`. |

---

## 11. Resolved Decisions & Prerequisites

**All 9 binding owner decisions by Rishabh Suri on Dec 29, 2026:**
1. **Daily snapshot:** Separate DevOps pipeline creates `PlaywrightAutomation` (PascalCase) in QA capturing seed data (not test runs); DevOps owns restore/reload.
2. **PII & comms:** Seed data holds nothing sensitive (no masking); outbound emails/webhooks are always off during runs.
3. **Runner host (updated Dec 29, 2026, 3:43 PM):** E2E Runner runs via Cursor CLI **exclusively on its own dedicated VM** (Mac fallback removed).
4. **Merged skill:** Merge **only** `playwright-best-practices` (`linqx-ops-offline-sync` dropped).
5. **Branching (updated Dec 29, 2026, 3:51 PM):** Long-lived trunk `E2E_BASE_BRANCH` = **`playwright_exploration`** (already exists on `origin` `Stratagen/FracPro-OPS/frac-pro-ops` at commit `2ba44ca75b`; runner preflight sanity-checks its presence on `origin`), short-lived `<work item ID>-<short-description>-e2e` branches merged into `playwright_exploration` by PR only after explicit approval, scheduled sync from `unified_production` into `playwright_exploration`; delegated to `linqx-branching-strategy`.
6. **Interim reports:** Zipped HTML report attached to chat.
7. **Field Tickets / test data:** Per-flow plan decision (in-progress via `+` icon; completed case by case); `claimCleanRecord` is optional.
8. **Plan approvers:** Rishabh Suri, Rupesh, and Pulkit Singhal.
8a. **External approver list (Dec 29, 2026, 4:35 PM):** Approver IDs and emails are **never hardcoded** in the spec or code. They live only in an external, uncommitted approval-list config that the plugin reads: path from `E2E_APPROVERS_FILE` (interactive default gitignored `e2e/.approvers.json`; committed `e2e/approvers.example.json` holds placeholders only; runner VM root-owned `/etc/e2e-approvers.json`). Each entry may hold `ids` for both the Teams/AAD user id and the ADO identity id, plus `emails`. The spec may name the three approvers, but their IDs come only from that external file.
9a. **Git credential source (Dec 29, 2026, 4:34 PM):** `E2E_RUNNER_GIT_PAT` is sourced from **Grok Bot's vault**, where it already lives. The E2E Runner fetches it from there, or Grok Bot copies it into the E2E Runner bot vault. Only the credential or its reference passes between the two bots' vaults, and no source code or repositories are moved or copied as part of credential handling. It is still injected into the harness env only and stripped from every child process.
9. **Runner-created PR (Dec 29, 2026, 4:00 PM):** After a single allowlisted `Push <id>` approval in `awaiting_handoff`, the E2E Runner harness pushes the story branch and **creates the PR into `playwright_exploration` itself** using a vaulted `E2E_RUNNER_GIT_PAT` (Code Read & Write on `frac-pro-ops`; ADO branch policies block direct pushes to `playwright_exploration`, `unified_*`, and `release_*`). PR review and merge stay human (no auto-complete).

**Collectable Prerequisites (not open design questions):**
| Prerequisite | Needed For | Owner |
| --- | --- | --- |
| Stable platform user IDs or emails of **Rupesh** and **Pulkit Singhal** (to be entered only in the external approver list: uncommitted `e2e/.approvers.json` / `E2E_APPROVERS_FILE`, and root-owned `/etc/e2e-approvers.json`) | **M0 / M3** | Rishabh Suri |
| DevOps `PlaywrightAutomation` daily snapshot refresh completion time & timezone (to set CI cron) | **M4** | DevOps |
| **One-time setup (needs Rishabh's approval):** Store `E2E_RUNNER_SECRET` in the E2E Runner bot vault | **M3** | Rishabh Suri |
| **Git credential source (Dec 29, 2026, 4:34 PM owner decision):** `E2E_RUNNER_GIT_PAT` already exists in **Grok Bot's vault** (the user's vault). The E2E Runner either reads it from that vault directly or Grok Bot copies the credential into the E2E Runner bot vault; only the credential (or a reference to it) moves between the two bots' vaults. No source code or repos are moved or copied as part of this. Still to do: verify ADO branch policies protecting `playwright_exploration`, `unified_*`, and `release_*` | **M3** | Rishabh Suri / Grok Bot |

---

## 12. Changes from v6 (`review-v6` Traceability)

| Review v6 # | Resolution in v7 |
| --- | --- |
| #1 (High) | Added non-interactive **Brainstorming Invocation Contract** (no questions, no visual companion, skip design/spec gates, no writes to `docs/superpowers/`, no commits, write `e2e/.runs/<runId>/brainstorm.md`, no `writing-plans`) + M1/M3 zero-input & clean `git status` exit check (Sec 4.1, 10.2). |
| #2 (High) | Updated `linqx-branching-strategy` addition with explicit override sentence for 0.2, 0.3, 0.6, 1.2, and 6.1 limited to `e2e/` work, preserving `unified_production` push ban (`branching-skill-addition.md`). |
| #3 (Med) | Changed adapter to "structured", added `## Additional Suggested Scenarios (no UAT mapping)`, added `approval.mjs validate-input`, passed `planner-input.md` contents inline to Planner, added adapter tests & M1 brainstorm-reflection check (Sec 4.1, 5.1, 10.1, 10.2). |
| #4 (Med) | Added `e2e/approvers.json` stable-ID allowlist enforced by `approval.mjs approve` in both modes, logged matched identity in `audit.jsonl`, added approver tests, recorded Rupesh/Pulkit IDs as prerequisite (Sec 4.2, 5.1, 8, 10.1, 11). |
| #5 (Med) | Removed `E2E_ORG_NAME`; `env.ts` sets `orgName: 'PlaywrightAutomation'` as a constant (Sec 3.3, 7, Appendix A.2). |
| #6 (Med) | Clarified preflight (`auth.setup.ts` org check + M0 DevOps outbound-off invariant), added mid-run refresh abort failure row, moved DevOps refresh time to M4 prerequisite, accepted stale snapshot via run date in summary (Sec 4.4, 5.1, 6, 11, Appendix A.5). |
| #7 (Med) | Named `ADO_READONLY_PAT` (Work Items Read only), vault-injected into runner env, never in argv/prompts, masked in logs/`audit.jsonl`, never passed to Playwright test processes (Sec 8, 9). |
| #8 (Med) | Declared superpowers `brainstorming` as required dependency, defined `runId = <story-id>-<YYYYMMDD-HHmmss>`, added 4 failure rows (brainstorming fail, adapter fail, ADO pull fail, VM down + Mac asleep) (Sec 2, 2.1, 4, 4.4). |
| #9 (Med) | Defined VM -> Mac failover mechanics: trigger, awake health check, between-runs only, shared single-host lock (`host, runId, heartbeat`), notify + queue when neither host available (Sec 8). |
| #10 (Low) | Standardized `branching-skill-addition.md` to one naming convention (`<work item ID>-<short-description>-e2e`). *(Corrected in v8: rule `0.6a` **does** exist in installed `linqx-branching-strategy` v1.4.0 — rotation 5 checked a stale v1.2.0 copy — and is now explicitly overridden for `e2e/` work.)* |
| #11 (Low) | Removed all `/workspace/...` and `/home/box/...` box paths from the spec; referenced "the E2E section of `linqx-branching-strategy` (pending approval)" (Sec 3.3, 5.2). |
| #12 (Low) | Required a **Brainstorm coverage** note in the plan overview (included/excluded brainstormed scenarios), checked by `approval.mjs validate` (Sec 4.1, 4.2, 5.1). |
| #13 (Low) | Restored `summary.mjs` exit `0` when `results.json` is missing (`"no results produced"`) (Sec 5.1). |
| #14 (Low) | Restored non-blocking hardcoded record/well/stage literal warning in `healer-guard.mjs after` for `@mutating` specs, surfaced in `summary.mjs` (Sec 5.1). |

---

## 13. Changes from v7 (`review-v7` Traceability)

| Review v7 # | Resolution in v8 |
| --- | --- |
| #1 (High) | Verified installed `linqx-branching-strategy` v1.4.0 (contains `0.6a`); extended `branching-skill-addition.md` to override `0.1`, `0.2`, `0.3`, `0.6`, `0.6a`, `1.2`, `1.4`, `2.1–4.2` + guardrails promotion clause, `6.1`, `6.4` (PR created only after approval), and Sec 7 for `e2e/` work; corrected Sec 12 row #10 (Sec 3.3, 12, `branching-skill-addition.md`). |
| #2 (Med) | Resolved interactive approval identity from `git config user.email` (optional `--by` rejected on mismatch with exit `1`); runner identity from chat sender metadata; recorded `identity_source` (`git-email` / `chat-sender-id`) in sidecar + `audit.jsonl`; added mismatch test (Sec 4.2, 5.1, 10.1). |
| #3 (Med) | Chose **E2E Runner's persistent store** (`runner-state/` with `lock.json` and `runs/<runId>/`), stage-end upload/download, 60 s heartbeat / 5 min stale rule, `awaiting_review` host transfer, in-flight restart from last completed stage, and M3 Mac failover exit check (Sec 8, 10.2). |
| #4 (Low) | Defined `e2e/approvers.json` schema (`{ approvers: [{ name, ids, emails }] }`), exact ID / case-insensitive email matching (no display names), and unit-test fixtures (Sec 4.2, 10.1). |
| #5 (Low) | Added `linqxDependencies` to `plugin.json` (Appendix A.1), defined glob-based `brainstorming/SKILL.md` resolution + exact abort message, and added `linqx-branching-strategy >= 1.4.0` version check (Sec 2, 2.1, Appendix A.1). |

---

## 14. Changes from v8 (`review-v8` Traceability)

| Review v8 # | Resolution in v9 |
| --- | --- |
| #1 (Med) | Removed `--runner-id`/`--runner-email` (all `--runner-*` flags except `--runner-approval <path>` rejected with exit `2`); added HMAC-SHA256 signed one-time `e2e/.runs/<runId>/runner-approval.json` + vault `E2E_RUNNER_SECRET` (harness-only, never in `e2e/.env`/agents/Playwright) + 10 min TTL + `used-nonces` replay check + CI tests + stated trust limits (Sec 4.2, 5.1, 9, 10.1, 11). |
| #2 (Med) | Replaced vague `runner-state/` with dedicated orphan branch `e2e-runner-state` in `frac-pro-ops` (separate clone/worktree, ref-scoped git credential), atomic acquire & 60 s heartbeat via `git push --force-with-lease=refs/heads/e2e-runner-state:<sha>`, `epoch` fencing on uploads, self-termination on heartbeat failure/loss, and partitioned-VM M3 exit test (Sec 8, 10.2, 11). |
| #3 (Low) | Added `"chat-sender-email"` to allowed `identity_source` values and added a CI fixture where sender ID is absent/unmatched and verified sender email matches (Sec 4.2, 5.1, 10.1). |

---

## 15. Changes from v9 (`review-v9` + Owner VM-Only Simplification)

| Item | Resolution in v10 |
| --- | --- |
| **Owner correction (2026-12-29 3:43 PM)** | Removed the Mac fallback entirely (**E2E Runner** runs exclusively on its own VM). Deleted `e2e-runner-state`, its scoped-credential prerequisite, shared lock, epoch fencing, cross-host heartbeats, push serialization/retry, 3-min cutoff, cross-host nonce storage, clock-sync rules, and M3 failover/partitioned-VM tests; replaced with local `e2e/.runs/active.lock` (PID + stale-PID check, held during `awaiting_review`, released on completion/cancel/72h expiry) and local VM state. This made Rotation 8 issue #2 and the cross-host failover sweep items moot (Header, Sec 4.4, 8, 10.2, 11). |
| **Review v9 #1 (Med) + sweep** | Added system-level `E2E_RUNNER_HOST=1` marker on the VM disabling `git config user.email` approval (`approval.mjs approve` requires valid HMAC `--runner-approval` or exits `1`), plus CI test and trust-limit note; kept HMAC-signed `runner-approval.json`, vault `E2E_RUNNER_SECRET`, and local `used-nonces` (Sec 4.2, 5.1, 8, 10.1). |
| **Review v9 #2 (Med) + failover sweep** | Made moot by owner's VM-only simplification (replaced cross-host `e2e-runner-state` push serialization/retry/heartbeat/nonce-sync/clock-sync with local `active.lock`). |
| **Review v9 #3 (Low)** | Extended `branching-skill-addition.md` to override rule `1.4`'s push-without-asking clause so both story-branch push and PR creation into `e2e` require explicit approval (Sec 3.3, `branching-skill-addition.md`). |

---

## 16. Changes from v10 (`review-v10` + Owner `playwright_exploration` Correction)

| Item | Resolution in v11 |
| --- | --- |
| **Review v10 #1 (Med)** | Runner-host detection now checks root-owned `/etc/e2e-runner-host` (mode `0644`) **or** non-empty `E2E_RUNNER_HOST`; VM `git config user.email` **must** be a non-approver bot identity (M3 setup check fails on match); added CI fixtures (a)–(c) and honest trust-limit note (root on VM out of scope) (Sec 4.2, 5.1, 8, 10.1, 10.2). |
| **Review v10 #2 (Med)** | Defined `active.lock` = `{ harnessPid, harnessStartTime, runId, storyId, startedAt }` acquired atomically with `O_EXCL` (`harnessPid` is the long-lived harness, never a stage PID; `/proc/<pid>` start time guards against PID reuse); added mid-run restart recovery marking runs `interrupted` (keeping lock, resuming only on allowlisted `Resume <story-id>`, else waiting until `Cancel <story-id>` or 72h expiry); added Sec 4.4 rows and M3 exit criteria (Sec 4.4, 8, 10.2). |
| **Review v10 #3 (Med)** | Harness fetches ADO into `e2e/.runs/<runId>/story.json` and strips both `ADO_READONLY_PAT` and `E2E_RUNNER_SECRET` from every Cursor CLI and Playwright child process; runner `/e2e-story` reads `story.json` and never calls ADO; added child-process env and missing-`story.json` tests (Sec 4, 4.3, 4.4, 8, 9, 10.1, 10.2). |
| **Review v10 #4 (Low — Moot by owner decision)** | Dropped branch-creation approval; replaced long-lived branch `e2e` with `E2E_BASE_BRANCH` = `playwright_exploration` (already exists on `origin` `Stratagen/FracPro-OPS/frac-pro-ops` at commit `2ba44ca75b`, so no publish prerequisite is needed—kept only a runner preflight sanity check on `origin`) across spec, `branching-skill-addition.md`, and CI YAML; kept `e2e` only for `e2e/` folder and `-e2e` story-branch suffix (Sec 3.3, 4, 4.4, 8, 10.2 M4, 11, Appendix A.5, `branching-skill-addition.md`). |
| **Rotation 9 Sweep (8 items)** | Added HMAC-signed `sidecarHmac` checked by harness `approval.mjs check` (+ CI fixture), root-owned `/etc/e2e-approvers.json` on VM, immediate deletion of `runner-approval.json` after `approve`, `sha256(story.json)` check before Planner, lock-ownership re-check before each stage, `interrupted` trigger reply, `Resume` allowlist/audit check, and stated `e2e/.env` & same-user limits (Sec 4, 4.2, 4.4, 5.1, 8, 9, 10.1, 10.2). |

---

## 17. Changes from v11 (`review-v11` + Walkthrough W1–W10 + Owner Runner-PR Decision)

| Item | Resolution in v12 |
| --- | --- |
| **Review v11 #1 (Med)** | Added atomic lock takeover on startup recovery for the **same `runId`** (`active.lock.takeover` -> `fs.renameSync`) when reloading `awaiting_review`/`awaiting_handoff` and while `interrupted` waits / on `Resume`; foreign-`runId` locks are reported and left alone; pre-stage ownership check now verifies `harnessPid`, `harnessStartTime`, and `runId`; added M3 restart+Resume refusal check (Sec 4.4, 8.3, 10.2). |
| **Review v11 #2 (Med)** | On a runner host, `approval.mjs check` without `E2E_RUNNER_SECRET` now fails closed (exit `1`: `"runner host: check must be run by the harness"`); harness runs `check` before launching Generator, and the Generator stage prompt skips agent-side `check`; added CI fixture and M3 criterion (Sec 4, 4.2, 4.3, 5.1, 8.1, 10.1, 10.2). |
| **Review v11 #3 (Med)** | Defined review chat notification (story ID/title, plan attached or inline, `planSha256`, `Approved <id>` / `Changes <id>: <notes>` / `Cancel <id>`), hash-bound `Approved`, allowlisted `Changes` revision loop (deletes sidecar, appends `## Reviewer Change Requests`, re-runs Planner + `validate`, re-posts & restarts 72h clock), and 3x post retry without auto-approval (Sec 4, 4.4, 8.1, 10.2). |
| **Review v11 #4 (Low)** | Added concrete `state.json` JSON schema and ordered 11-stage list (`preflight -> ... -> handoff`) with `lastCompletedStage` and 72h `expiresAt` rules (Sec 8.2). |
| **End-to-End Sequence Table + Walkthrough W1–W10** | Added Sec 8.1 **End-to-End Runner Sequence** as single source of truth and fixed all 10 gaps: W1 allowlisted triggers; W2 clean `git status --porcelain` preflight; W3 harness-owned branch creation (+ timestamp suffix on collision); W4 single Planner retry on `validate` failure; W5 harness-owned `healer-guard.mjs` before/after; W6 local commit + `awaiting_handoff` + `Push <id>`; W7 runner-created PR (below); W8 lock held through `awaiting_handoff`; W9 stage failure -> `failed` (not `interrupted`); W10 strict status-gated commands (Sec 4, 4.4, 5.1, 8.1–8.3, 10.2). |
| **Owner decision (2026-12-29 4:00 PM — W7)** | Runner pushes the approved story branch and **creates the PR into `playwright_exploration` itself** on a single allowlisted `Push <id>` approval using vaulted **`E2E_RUNNER_GIT_PAT`** (Code Read & Write on `frac-pro-ops`; stripped from all children; ADO branch policies protect `playwright_exploration`, `unified_*`, and `release_*`; PR review & merge stay human, no auto-complete). Updated `branching-skill-addition.md`, Sec 8, 9, 10.1, 10.2, and Sec 11 (Decision #9 + prerequisite). |

---

## 18. Changes from v12 (`review-v12` + Consistency Sweep C1–C15)

| Item | Resolution in v13 |
| --- | --- |
| **Review v12 #1 (Med)** | Separated interactive slash commands (Sec 4.3 explicitly interactive-only) from E2E Runner per-stage prompts **S1–S4** in new **Sec 8.4**; updated Sec 8.1 actors and Sec 4 steps 2–7 so no runner stage invokes `/e2e-story`, `/e2e-generate`, or `/e2e-heal` (Sec 2, 4, 4.3, 8.1, 8.4, 10.1). |
| **Review v12 #2 (Med)** | Added **terminal cleanup** (Sec 8.3) before lock release on `failed`/`cancelled`/`expired` runs: moves uncommitted/untracked non-ignored files to `e2e/.runs/<runId>/leftovers/`, saves unpushed commits via `git bundle create`, switches to `playwright_exploration`, deletes local story branch, verifies clean `git status --porcelain`, reports in chat (never `git clean -fdx`/`git reset --hard`; keeps lock if cleanup fails); on `completed`, switches back to `playwright_exploration` (Sec 4, 4.4, 8.1, 8.3, 10.2, `branching-skill-addition.md`). |
| **Review v12 #3 (Low)** | Specified that `Changes <id>: <notes>` appends notes (with sender + timestamp) to **`e2e/.runs/<runId>/planner-input.md`** under `## Reviewer Change Requests`, passed inline to S2 Planner rerun; `approval.mjs validate-input` permits this heading + added CI fixture (Sec 4.1, 5.1, 8.1, 10.1). |
| **Review v12 #4 (Low)** | Harness checks `expiresAt` on a **15-minute timer**, on **every incoming command or trigger** (before applying it), and on startup; expired runs run terminal cleanup, release `active.lock`, and late commands reply `"US #<id> expired"` (Sec 4, 4.4, 8.1, 8.2, 8.3, 10.2). |
| **Consistency Sweep (C1–C8, C11, C13–C15)** | Applied all 12 actionable items: C1 `runId` ownership; C2 removed runner clause from 4.3; C3 S1–S4 references in Sec 4; C4 replaced handoff cancel/expiry branch retention with bundle + cleanup; C5 push-succeeded/PR-failed retry once + report remote branch; C6 `completed` switches back to `playwright_exploration`; C7 early failures post error notice while `summary.mjs` runs from `verify_heal` onward; C8 15-min timer + per-command expiry in 4.4; C9 dirty-tree note (outside changes); C11 cleanup note in `branching-skill-addition.md`; C13 `validate-input` CI fixture; C14 M3 cleanup & 15-min expiry checks; C15 `brainstorm` vs `adapter` `lastCompletedStage` rule in 8.2. |

---

## 19. Changes from v13 (`review-v13` + Ripples R1–R15)

| Item | Resolution in v14 |
| --- | --- |
| **Review v13 #1 (Med)** | Replaced "move files" cleanup with file-state cleanup in strict order: `git status --porcelain=v1 -z` -> copy changed/untracked files + `git diff HEAD --binary > leftovers/tracked.patch` -> `git restore --source=HEAD --staged --worktree -- <paths>` (scoped to reported tracked paths; never `reset --hard`/`clean -fdx`) -> remove copied untracked files -> bundle unpushed commits -> `git switch playwright_exploration` & `git branch -D` -> verify clean. Added allowlisted `Unlock <id>` operator recovery (retries cleanup, releases lock only if clean) and M3 tracked re-run + `Unlock` checks (Sec 4.4, 8.1, 8.3, 10.2). |
| **Review v13 #2 (Low)** | Reordered `context` before `branch` (`preflight -> context -> branch -> ...`); defined deterministic `slug` rule (lowercase, non-alnum -> `-`, collapse, trim, max 40 chars without trailing `-`, fallback `story`), stored in `state.json` and `story.json`, reused across branch, plan, sidecar, and tests dir, and checked by `approval.mjs validate` (Sec 3.3, 4, 4.1, 5.1, 8.1, 8.2, 10.1, `branching-skill-addition.md`). |
| **Ripples R1–R8, R10–R15 (14 edits)** | Applied all 14 actionable ripples: R1 swapped Sec 4 steps 1–2; R2 swapped Sec 8.1 `context`/`branch` rows; R3 added `slug` & order to Sec 8.2; R4 `context` failure cleanup no-op for branch; R5 reworded "if a story branch was created" in 4.4; R6 `Resume` at `branch` reuses `state.json` `slug`; R7 adapter copies paths from `story.json`; R8 `<short-description>` = `slug` in Sec 3.3 & `branching-skill-addition.md`; R10 updated cleanup in 8.1 & 8.3; R11 added `Unlock` to status-gated commands; R12 added cleanup-failure row in 4.4; R13 added `"previous run cleanup failed; send Unlock <id>"` trigger reply; R14 added tracked re-run & `Unlock` M3 checks; R15 added `slug` CI fixtures. |

---

## 20. Review History (Rotations 1–12)

| Rotation | Reviewer Findings (H / M / L) | Root-Cause Split | Key Fixes Applied |
| --- | --- | --- | --- |
| **R1** (`v1 -> v2`) | 24 (9H / 11M / 4L) | Request 7 · Plan 8 · Both 9 *(1 rejected: #11(b))* | Switched to `playwright-test` MCP in root `.cursor/mcp.json`, orchestrator Healer cap, Snapshot Contract, `json` reporter, `env.ts` prod kill switch, named **E2E Runner**. |
| **R2** (`v2 -> v3`) | 18 (7H / 7M / 4L) | Request 2 · Plan 10 · Both 6 | `npm --prefix e2e exec` MCP launch, sidecar `.approval.json`, 3 deterministic scripts (`approval.mjs`, `healer-guard.mjs`, `summary.mjs`), mirrored `templates/e2e/` + `tsconfig.json`, simplified runner/scope. |
| **R3** (`v3 -> v4`) | 14 (4H / 6M / 4L) — *Yes-with-fixes* | Request 1 · Plan 11 · Both 2 | Backup/`fs.copyFileSync` Healer restore, TS 5 AST guard + `.runs/<runId>/healer-meta.json`, recursive `summary.mjs` setup handling + Node `zlib` zip, `scripts/*.test.mjs`, M0–M4 Build Plan. |
| **R4** (`v4 -> final`) | 6 (1H / 4M / 1L) — *Solid-with-minor-fixes* | Confirmation pass (direct fixes) | AST guard freezes matcher+expected args while allowing locator fixes + blocks `try`/`if` & incomplete `fixme`; `NODE_PATH` in Plugin CI; backtick/`**Seed:**` validation; `claimCleanRecord` wait; `Cancel <story-id>`. |
| **R5** (`v6 -> v7`) | **14 (2H / 7M / 5L)** | **Request 0 · Plan 9 · Both 5** | Non-interactive `brainstorming` override contract, `linqx-branching-strategy` explicit rule overrides, `validate-input` + inline Planner delivery + Brainstorm coverage note, `e2e/approvers.json` allowlist, constant `PlaywrightAutomation`, `ADO_READONLY_PAT`, VM/Mac failover + lock, restored missing-`results.json` exit `0` & hardcoded-literal warning. |
| **R6** (`v7 -> v8`) | **5 (1H / 2M / 2L)** | **Request 0 · Plan 2 · Both 3** | Fixed stale v1.2.0 branching-skill check (installed is v1.4.0 with `0.6a`): extended `e2e/` overrides incl. `0.6a`, `2.1–4.2`, `6.4`; `git config user.email` interactive identity + `identity_source`; E2E Runner `runner-state/` store (60 s heartbeat / 5 min stale) + M3 failover check; `approvers.json` schema; `linqxDependencies` + startup skill checks. |
| **R7** (`v8 -> v9`) | **3 (0H / 2M / 1L)** | **Request 0 · Plan 1 · Both 2** | HMAC-signed one-time `runner-approval.json` + vault `E2E_RUNNER_SECRET` (rejected `--runner-*` identity flags); orphan branch `e2e-runner-state` with `--force-with-lease` CAS, `epoch` fencing, self-termination, separate worktree & partitioned-VM M3 test; added `chat-sender-email` + fixture; recorded two one-time setup prerequisites. |
| **R8** (`v9 -> v10`) | **3 (0H / 2M / 1L)** | **Request 0 · Plan 1 · Both 2** *(+ 6 sweep items)* | Applied #1 (`E2E_RUNNER_HOST=1` system-level marker disabling git-email fallback on VM) and #3 (`1.4` push-without-asking override in branching addition); owner removed Mac fallback, making #2 and the cross-host failover sweep moot (replaced `e2e-runner-state`/fencing with local `e2e/.runs/active.lock` + PID/stale-PID check). |
| **R9** (`v10 -> v11`) | **4 (0H / 3M / 1L)** | **Request 0 · Plan 0 · Both 3 · Moot 1** *(+ 8 sweep items)* | Root-owned `/etc/e2e-runner-host` & `/etc/e2e-approvers.json` + mandatory non-approver VM git email + signed `sidecarHmac` checked by harness + delete `runner-approval.json`; `O_EXCL` `active.lock` (`harnessPid` + `harnessStartTime`) + `interrupted` restart recovery & allowlisted `Resume`; harness ADO fetch -> `story.json` (+ `sha256` check) & secret stripping; owner corrections: VM-only confirmed and long-lived branch already exists on `origin` as `E2E_BASE_BRANCH` = `playwright_exploration` (`2ba44ca75b`), making #4 moot. |
| **R10** (`v11 -> v12`) | **4 (0H / 3M / 1L)** | **Request 0 · Plan 2 · Both 2** *(+ 10 walkthrough fixes W1–W10)* | Atomic `active.lock` takeover on recovery (+ `runId` check); fail-closed runner `approval.mjs check` + Generator prompt; review chat post with `planSha256` & `Changes` flow; `state.json` schema & ordered stages; Sec 8.1 End-to-End Runner Sequence table + W1–W10; owner decision (4:00 PM): runner pushes & creates PR into `playwright_exploration` itself on allowlisted `Push <id>` via vaulted `E2E_RUNNER_GIT_PAT` + ADO branch policies. |
| **R11** (`v12 -> v13`) | **4 (0H / 2M / 2L)** | **Request 0 · Plan 2 · Both 2** *(+ 12 consistency fixes)* | Runner stage prompts S1–S4 in Sec 8.4 (4.3 interactive-only); terminal cleanup into `leftovers/` + `.bundle` + switch to `playwright_exploration` & delete local story branch; `Changes` appended to `planner-input.md` (`validate-input` permits heading + CI fixture); 15-min timer + per-command/trigger `expiresAt` check; C1–C8, C11, C13–C15 reconciled across all sections. |
| **R12** (`v13 -> v14`) | **2 (0H / 1M / 1L)** | **Request 0 · Plan 1 · Both 1** *(+ 14 ripple edits)* | File-state terminal cleanup (copy + `tracked.patch` + scoped `git restore` + remove untracked + bundle + switch/delete) + allowlisted `Unlock <id>` recovery & M3 tracked re-run checks; reordered `context` before `branch` + deterministic `slug` rule in `state.json`/`story.json`/`approval.mjs validate` + R1–R8, R10–R15 reconciled. |

---

## Appendix A — Concrete Templates

### A.1 `.cursor-plugin/plugin.json`
```json
{
  "name": "linqx-playwright-testing",
  "description": "Independent LINQX Playwright E2E plugin: Brainstorm -> Planner -> Review -> Generator -> Healer workflow, deterministic AST guardrails, and ADO CI templates for frac-pro-ops",
  "version": "1.0.0",
  "author": { "name": "Rishabh Suri" },
  "repository": "https://github.com/rishabhsuri1/cursor-skills/tree/main/team-custom/linqx-playwright-testing",
  "license": "MIT",
  "keywords": ["playwright", "e2e", "testing", "linqx", "frac-pro-ops"],
  "linqxDependencies": [
    { "name": "superpowers/brainstorming", "required": true },
    { "name": "playwright-best-practices", "version": "1.2", "required": true },
    { "name": "linqx-branching-strategy", "version": ">=1.4.0", "required": true },
    { "name": "playwright-test MCP", "required": true }
  ]
}
```

### A.2 `templates/e2e/config/env.ts` & `templates/tsconfig.json`
`templates/tsconfig.json`: `{ "compilerOptions": { "module": "commonjs", "target": "es2022", "esModuleInterop": true, "skipLibCheck": true, "strict": true, "types": ["node"] }, "include": ["e2e/**/*.ts"] }`
```ts
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const ALLOWED_BASE_URLS = new Set(['https://ops-qa.fracpro.ai', 'https://ops-uat.fracpro.ai']);

function requireEnv(key: string): string {
  const val = process.env[key]?.trim();
  if (!val) throw new Error(`[e2e/config/env] Missing required env var: ${key}`);
  return val;
}

const baseUrl = requireEnv('E2E_BASE_URL').replace(/\/+$/, '');
if (!ALLOWED_BASE_URLS.has(baseUrl)) {
  throw new Error(`[e2e/config/env] BLOCKED: ${baseUrl} outside allowlist (prod kill switch).`);
}

export function requireCredentials(): { username: string; password: string } {
  return { username: requireEnv('E2E_USERNAME'), password: requireEnv('E2E_PASSWORD') };
}

export const E2E_ENV = {
  baseUrl,
  orgName: 'PlaywrightAutomation',
  isCI: !!process.env.CI,
  headless: process.env.CI ? true : process.env.E2E_HEADLESS === 'true',
  authFile: path.resolve(__dirname, '../.auth/user.json'),
} as const;
```

### A.3 `templates/e2e/playwright.config.ts`
```ts
import { defineConfig } from '@playwright/test';
import { E2E_ENV } from './config/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL: E2E_ENV.baseUrl,
    channel: 'chrome',
    headless: E2E_ENV.headless,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'chrome', dependencies: ['setup'], use: { storageState: E2E_ENV.authFile } },
  ],
});
```

### A.4 `templates/e2e/fixtures/test.ts` (Skeleton — `claimCleanRecord` Optional)
```ts
import { test as base, expect, type Page, type Locator } from '@playwright/test';
import { E2E_ENV } from '../config/env';

// Optional per-flow helper when a scenario chooses to pick an unused row from a list
export async function claimCleanRecord(
  opts: { list: Locator; isClean: (row: Locator) => Promise<boolean>; timeoutMs?: number },
): Promise<Locator> {
  try {
    await opts.list.first().waitFor({ state: 'visible', timeout: opts.timeoutMs ?? 15_000 });
  } catch {
    throw new Error(`No clean record visible in ${E2E_ENV.orgName} (list never hydrated)`);
  }
  const count = await opts.list.count();
  for (let i = 0; i < count; i++) {
    const row = opts.list.nth(i);
    if (await opts.isClean(row)) return row;
  }
  throw new Error(`No clean record matching predicate in ${E2E_ENV.orgName}`);
}

export const test = base.extend<{ orgReadyPage: Page }>({
  orgReadyPage: async ({ context, page }, use) => {
    // Optional MSAL sessionStorage restore (strictly origin-guarded):
    // await context.addInitScript(({ origin, data }) => { if (window.location.origin === origin) Object.assign(sessionStorage, data); }, ...);
    await page.goto('/');
    // Verify/select E2E_ENV.orgName ('PlaywrightAutomation') in every context (IndexedDB is not in storageState)
    await use(page);
  },
});
export { expect };
```

### A.5 `templates/azure-pipelines/e2e-playwright.yml`
```yaml
trigger: none
schedules:
  - cron: "0 23 * * *" # UTC = 4:30 AM IST, after the DevOps PlaywrightAutomation refresh window (12:00–4:00 AM IST, confirmed Dec 29, 2026)
    displayName: Nightly QA E2E
    branches: { include: [playwright_exploration] } # E2E_BASE_BRANCH per linqx-branching-strategy
pool: { vmImage: 'ubuntu-latest' }
variables:
  - group: linqx-e2e-qa-secrets # E2E_BASE_URL, E2E_USERNAME (secret), E2E_PASSWORD (secret); org is constant PlaywrightAutomation
jobs:
  - job: PlaywrightE2E
    timeoutInMinutes: 45
    steps:
      - task: NodeTool@0
        inputs: { versionSpec: '22.x' }
      - script: npm ci && npx playwright install chrome --with-deps
        workingDirectory: e2e
        displayName: Install E2E dependencies & Chrome
      - script: npx playwright test
        workingDirectory: e2e
        displayName: Run deterministic Playwright E2E suite (zero LLM)
        env:
          CI: 'true'
          E2E_BASE_URL: $(E2E_BASE_URL)
          E2E_USERNAME: $(E2E_USERNAME)
          E2E_PASSWORD: $(E2E_PASSWORD)
      - script: node scripts/summary.mjs --ci
        workingDirectory: e2e
        condition: always()
        displayName: Emit summary & test.fixme() warnings
      - script: test -f test-results/junit.xml && echo '##vso[task.setvariable variable=HAS_JUNIT]true' || echo '##vso[task.setvariable variable=HAS_JUNIT]false'
        workingDirectory: e2e
        condition: always()
        displayName: Check JUnit XML exists
      - task: PublishTestResults@2
        condition: and(succeededOrFailed(), eq(variables['HAS_JUNIT'], 'true'))
        inputs:
          testResultsFormat: 'JUnit'
          testResultsFiles: 'e2e/test-results/junit.xml'
      - script: test -d playwright-report && echo '##vso[task.setvariable variable=HAS_REPORT]true' || echo '##vso[task.setvariable variable=HAS_REPORT]false'
        workingDirectory: e2e
        condition: always()
        displayName: Check HTML report exists
      - task: PublishPipelineArtifact@1
        condition: and(always(), eq(variables['HAS_REPORT'], 'true'))
        inputs:
          targetPath: 'e2e/playwright-report'
          artifact: 'playwright-html-report'
```
