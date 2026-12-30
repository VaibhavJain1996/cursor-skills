---
name: classic-branching-strategy
description: "LINQX branching, merge and pull request strategy for Classic/Liveplus, MiniFrac, and Core+ frontend and backend: fracpro-agile, fracprowebsrv, scalable-ingest-service, and Core Plus experimental repos. Use when a developer creates or cuts a branch, names a feature branch, merges, resolves merge conflicts, promotes or releases a change to QA, UAT, Stage or production, or raises or targets a PR, e.g. 'create a branch for US 164772', 'merge to QA', 'raise PR to UAT', 'promote to Stage', 'deploy scalable ingest', 'UI QA PR', 'MiniFrac UAT', 'Core+ QA PR'."
license: UNLICENSED
metadata:
  author: LINQX Classic team
  version: 1.2.1
  verified: 2026-12-30
---

# LINQX Classic branching strategy (frontend + backend)

**Guardrails:** never commit or push directly to an environment main listed below; never force-push; never approve, complete or merge PRs into those environment branches yourself; never create, change or delete ADO service hooks. These repos do **not** use the FracPro-OPS `release_*` / `unified_*` ladder. Resolve names from the Branch set tables, then follow the repo-specific and product-specific flow.

Verified in Azure DevOps on **2026-12-30**.

## Product lines

| Product | UI repo | Backend | Current env PR targets |
|---|---|---|---|
| Liveplus | `Live Plus` / `fracpro-agile` | `fracprowebsrv` + `scalable-ingest-service` | Liveplus ladder below |
| MiniFrac | Same `fracpro-agile` tree | Same `fracprowebsrv` env mains | UI has one branch, UAT only: `wtt/devlopment/miniFracUat` |
| Core+ | Same `fracpro-agile` tree (`apps/core-plus`) | Confirm with the tech lead. `fracprowebsrv` has no `coreplus` heads. | `origin/coreplus/env/dev/main` and `origin/coreplus/env/QA-branch/main` |
| Core Plus experimental | `Core Plus` / `experimental-ui` | `Core Plus` / `experimental-server` (+ engine/libs) | `main` and `coreplus-experimental` |

Keep the ladders separate. A Liveplus PR does not target a Core+ branch. A Core+ PR does not target `wtt/liveplus/*`. MiniFrac UI PRs target `wtt/devlopment/miniFracUat` only. The branch name uses the historical spelling `devlopment`.

## Repos

| Layer | Service | ADO project / repo | Default branch | Local checkout |
|---|---|---|---|---|
| Frontend | Liveplus / MiniFrac / Core+ UI | `Live Plus` / `fracpro-agile` | `main` (stale; not an env deploy branch) | `D:\Azure\Live+UI\fracpro-agile` |
| Backend | Fracpro Web Service | `Fracpro-Classic` / `fracprowebsrv` | `liveplus/master` (stale; not an env deploy branch) | `D:\Azure\Classic\fracprowebsrv` |
| Backend | Scalable Ingest Service | `Fracpro-Classic` / `scalable-ingest-service` | `main` | `D:\Azure\Classic\scalable-ingest-service` |
| Backend (legacy) | Liveplus server | `Live Plus` / `liveplus-server` | env mains exist; last QA merge 2026-10-05 | `D:\Azure\Live+\liveplus-server` |
| Frontend | Core Plus experimental UI | `Core Plus` / `experimental-ui` | `main` | none in this workspace |
| Backend | Core Plus experimental server | `Core Plus` / `experimental-server` | `main` | none in this workspace |

- Frontend remote: `https://dev.azure.com/Stratagen/Live%20Plus/_git/fracpro-agile`
- Backend remotes: `https://dev.azure.com/Stratagen/Fracpro-Classic/_git/fracprowebsrv` and `.../scalable-ingest-service`
- Core Plus remotes: `https://dev.azure.com/Stratagen/Core%20Plus/_git/experimental-ui` and sibling `experimental-*` repos
- A second `fracpro-agile` exists in `FracPro-OPS`. Its `wtt/liveplus/QA` tip (`16ad806e`) is **not** the Live Plus tip (`1c656c74`). Use the Live Plus remote that the local checkout already has.
- Classic also has `Fracpro-Classic/fracprowebui`. Current Liveplus UI work is in `fracpro-agile`.
- `Core Plus` / `coreplus-ui` and `coreplus-server` are empty (no branches). Current Core+ UI work is in `fracpro-agile`.

## Environment map (frontend + backend)

| Environment | Liveplus UI `fracpro-agile` PR target | MiniFrac UI `fracpro-agile` PR target | Core+ UI `fracpro-agile` PR target | Backend `fracprowebsrv` PR target | Backend `scalable-ingest-service` |
|---|---|---|---|---|---|
| Dev | `wtt/liveplus/DEV` | none; MiniFrac UI is UAT only | `origin/coreplus/env/dev/main` | confirm with tech lead | `main`, then pipeline `targetEnvironment=dev` |
| QA | `wtt/liveplus/QA` | none; MiniFrac UI is UAT only | `origin/coreplus/env/QA-branch/main` | `liveplus/env/qa/main` | `main`, then pipeline `targetEnvironment=qa` |
| UAT | `origin/uat` | `wtt/devlopment/miniFracUat` | none found; ask the tech lead | `liveplus/env/uat/main` | `main`, then pipeline `targetEnvironment=uat` |
| Stage (pre-prod) | `wtt/liveplus/STAGING` | none; MiniFrac UI is UAT only | none found; ask the tech lead | `liveplus/env/stage/main` | `main`, then pipeline `targetEnvironment=stage` |
| Production | `wtt/liveplus/PROD` | none; MiniFrac UI is UAT only | none found; ask the tech lead | `liveplus/env/prod/main` | `main` or confirmed prod snapshot, then pipeline `targetEnvironment=prod` |

Stage is the Classic name for pre-prod. Frontend UAT's current PR target is the branch literally named `origin/uat` (the `origin/` prefix is part of the branch name). Core+ `origin/` prefixes are also part of the branch name.

---

## Branch set (fracpro-agile Liveplus, verified in ADO Live Plus)

Liveplus UI keeps one long-lived branch per environment. Feature work is raised as a PR **into that environment branch**. MiniFrac UI does not use this Liveplus ladder.

| Environment | Environment branch (PR target) | Tip (2026-12-30) | Tip commit |
|---|---|---|---|
| QA | `wtt/liveplus/QA` | `1c656c748` | Merged PR 22596: `Wtt/manualjob remove/QA` (2026-12-29 09:27:12 +0000) |
| UAT | `origin/uat` | `c7c1f582e` | Merged PR 22603: `Wtt/Job&ASCII CodeMove/UAT` (2026-12-29 11:44:18 +0000) |
| Stage | `wtt/liveplus/STAGING` | `e693e0600` | Merged PR 22311: worked on `#170662` (2026-12-22 11:09:14 +0000) |
| Production | `wtt/liveplus/PROD` | `5cedf19ce` | Merged PR 22313: worked on `#170662` (2026-12-22 11:12:01 +0000) |
| Dev | `wtt/liveplus/DEV` | `2d7175b9d` | Merged PR 22308: worked on `#170662` (2026-12-22 11:08:58 +0000) |

- `azure-pipelines.yml` on Liveplus QA triggers on `wtt/liveplus/QA`.
- `main` exists (`e7191ffce`, 2026-03-02, `Added pull_request_template.md`) and is the repo default, but it is **not** the Liveplus env flow.
- Stale Liveplus heads, not current PR targets unless the tech lead says so: `wtt/liveplus/UAT` (`5324ffef10`, 2026-05-07), `wtt/liveplus/TEST-UAT` (`6da6788037`, 2026-05-08).
- Alternate heads that exist but are **not** the current Liveplus QA/UAT PR targets: `origin/liveplus/env/QA-branch/main` (`9b14ed10e`, 2026-11-30, Merged PR 21033), `origin/liveplus/env/dev/main` (`20e55f5f7`, 2026-12-18, Merged PR 21736 Core+ IFP and 3D visualization).
- Personal branches such as `wtt/liveplus/vaibhav_QA` are work branches. Recent PRs have used them as **sources** into `wtt/liveplus/QA`. They are not environment mains.
- Ignore backup, `_old`, `*-revert-from-*`, and personal `*/QA` / `*/UAT` copies as targets.
- Environment lines have drifted. `wtt/liveplus/QA` vs `STAGING` is 37 / 157 commits; vs `PROD` is 37 / 214. Never merge one environment branch into another unless the tech lead asks for a named movement PR.

### Recent first-parent commits (fracpro-agile Liveplus)

**QA `wtt/liveplus/QA`**
- `1c656c748` 2026-12-29 Merged PR 22596 `Wtt/manualjob remove/QA`
- `871169519` 2026-12-29 Merged PR 22582 `Wtt/interruption bugs/QA`
- `1d02ec5c8` 2026-12-24 Merged PR 22482 `US-#162357 Cache fix`
- `615069e46` 2026-12-23 Merged PR 22397 `US #162350 automatic interruptions`
- `0e2ac0b7b` 2026-12-23 Merged PR 22373 `US-#162357 changes as per new comment`

**UAT `origin/uat`**
- `c7c1f582e` 2026-12-29 Merged PR 22603 `Wtt/Job&ASCII CodeMove/UAT`
- `0354ae925` 2026-12-22 Merged PR 22300 `#170662`
- `feaade560` 2026-12-10 Merged PR 21628 `Wtt/MQTT CodeMove/UAT`
- `8c579374b` 2026-11-30 Merged PR 21042 `30 11 2026 uat movement`

**Stage `wtt/liveplus/STAGING`**
- `e693e0600` 2026-12-22 Merged PR 22311 `#170662`
- `d75a1c493` 2026-12-11 Merged PR 21763 `Wtt/MQTT CodeMove/STAGING`
- `8ff6457eb` 2026-11-13 Merged PR 20186 `staging movement (uat to stage)`

**Prod `wtt/liveplus/PROD`**
- `5cedf19ce` 2026-12-22 Merged PR 22313 `#170662`
- `91f201c4d` 2026-12-14 Merged PR 21857 `Wtt/MQTT ProdTickets/PROD`
- `616d6122d` 2026-11-18 Merged PR 20528 `Wtt/liveplus/prod 16nov`

Observed naming: feature/promotion branches often use `wtt/<short-description>/<ENV>`, e.g. `wtt/manualjob-remove/QA`, `wtt/Job&ASCII-CodeMove/UAT`, `wtt/MQTT-CodeMove/STAGING`.

---

## Branch set (fracpro-agile MiniFrac, verified in ADO Live Plus)

MiniFrac has no separate ADO repo. MiniFrac UI has **one** long-lived branch, and that branch is UAT: `wtt/devlopment/miniFracUat`. The spelling is `devlopment`, not `development`. `wtt/development/miniFracUat` does not exist.

| Environment | Environment branch (PR target) | Tip (2026-12-30) | Tip commit |
|---|---|---|---|
| UAT | `wtt/devlopment/miniFracUat` | `81dfe3a945` | Merged PR 18619: Dev Bug 147261 Table Rows Deleted Unexpectedly (2026-10-13 11:55:27 +0000) |
| Dev / QA / Stage / Prod | none | — | MiniFrac UI has no other environment branch |

- Feature work is raised as a PR **into `wtt/devlopment/miniFracUat`**. Recent sources: `Bug/UAT-POC`, `wtt/development/minifracUat-horner`, `wtt/devlopment/harman2/miniFracUat`, `wtt/PlotPrefrences/harman/UAT`.
- `azure-pipelines.yml` on this tip is manual (`trigger: none`), namespace `orchestrator-uat`, service `agile-poc-ui`. After a human merges the PR, run that pipeline against `wtt/devlopment/miniFracUat`.
- Personal MiniFrac work branches (`wtt/development/minifracUat-Richa`, `wtt/devlopment/harman/miniFracUat`, `Bug/UAT-POC`) are sources, not the environment main.
- Ignore older MiniFrac heads such as `qa-minifrac`, `uat-minifrac`, and `wtt/LivePlus-minifrac/dev` unless the tech lead names them.
- Backend MiniFrac APIs still live in `fracprowebsrv`. That repo has no `minifrac` heads. MiniFrac backend PRs go to the `liveplus/env/<env>/main` ladder.

### Recent first-parent commits (`wtt/devlopment/miniFracUat`)

- `81dfe3a945` 2026-10-13 Merged PR 18619 Dev Bug 147261
- `bdbaf7a96c` 2026-10-13 Merged PR 18618 Bug - 120376
- `105f0ef782` 2026-10-08 Merged PR 18466 Dev Bug 147267
- `797b0c9d00` 2026-10-08 Merged PR 18464 Dev Bug 147409
- `83c6645602` 2026-10-08 Merged PR 18461 Dev Bug 147266
- `96b77b87f5` 2026-10-08 Merged PR 18448 Dev Bug 147262
- `8078920b3f` 2026-10-06 Merged PR 18353 Dev Bug 147255
- `511f48fbe5` 2026-10-05 Merged PR 18308 Dev Bug 147136

---

## Branch set (fracpro-agile Core+, verified in ADO Live Plus)

Core+ UI lives in `fracpro-agile` under `apps/core-plus`. It has its own DEV and QA mains. Feature work is raised as a PR **into that Core+ environment branch**.

| Environment | Environment branch (PR target) | Tip (2026-12-30) | Tip commit |
|---|---|---|---|
| QA | `origin/coreplus/env/QA-branch/main` | `a34620ff7` | Merged PR 22669: Prevent failed layers zero depth from passing through as initiation highlight (2026-12-30 09:02:41 +0000) |
| Dev | `origin/coreplus/env/dev/main` | `d5e84fcd2` | Merged PR 22298: `dev sync from qa` (2026-12-22 06:36:25 +0000) |
| UAT / Stage / Prod | none found | — | Ask the tech lead. Do not invent `origin/coreplus/env/uat/main` or reuse Liveplus UAT/STAGING/PROD. |

- The `origin/` prefix is part of the Core+ branch name, same pattern as Liveplus `origin/uat`.
- Core+ QA vs DEV has drifted: 143 / 11 commits. Never merge Core+ QA into Core+ DEV, or the reverse, unless the tech lead asks for a named sync PR. Recent DEV history includes named sync PRs (`dev sync from qa`).
- Recent Core+ QA PR sources: `qa/rahul/coreplus`, `wtt/corePlus-Bugs/QA`, `origin/coreplus/qa-movement`.
- Recent Core+ DEV PR sources: `corep-live/richa-dev`, `dev/rahul/coreplus`, `wtt/liveplus/dev-coreplus`.
- Other Core+ heads that are work branches, not env mains: `origin/coreplus/qa-movement` (`4e08478e7`, 2026-12-24), `origin/coreplus-only/dev` (`bbfeea83a0`, 2026-11-18), `coreplus/richa-dev`, `qa/rahul/coreplus`, `dev/rahul/coreplus`, `wtt/corePlus-Bugs/QA`.
- `azure-pipelines.yml` on the Core+ QA tip still triggers on `wtt/liveplus/QA` and can build `serviceSelection=coreplus-ui` (`apps/core-plus`). The Core+ DEV tip yaml triggers on `wtt/liveplus/DEV`. Confirm the Core+ deploy pipeline and branch with the tech lead after the PR lands.
- `fracprowebsrv` and `scalable-ingest-service` have no `coreplus` heads. Confirm the Core+ backend repo and env main with the tech lead before cutting backend work.

### Recent first-parent commits (fracpro-agile Core+)

**QA `origin/coreplus/env/QA-branch/main`**
- `a34620ff7` 2026-12-30 Merged PR 22669 failed-layers zero depth `#165978`
- `6311f0a01` 2026-12-30 Merged PR 22664 hover styling and row selection
- `6f77b8976` 2026-12-29 Merged PR 22598 bulk edit confirmation modal
- `34b4b8bbd` 2026-12-29 Merged PR 22593 bulk edit validation
- `394429c25` 2026-12-28 Merged PR 22526 locked zero boundary
- `73e365d02` 2026-12-28 Merged PR 22521 `Wtt/corePlus Bugs/QA`

**Dev `origin/coreplus/env/dev/main`**
- `d5e84fcd2` 2026-12-22 Merged PR 22298 `dev sync from qa`
- `3a23d5872` 2026-12-21 Merged PR 22269 Bring PR 21736 Core+ IFP and 3D visualization onto the DEV branch
- `f6d5860f3` 2026-12-21 Merged PR 22182 `dev sync qa`
- `661e51047` 2026-12-18 Merged PR 22158 `dev and sync`
- `2fa2ce23e` 2026-12-17 Merged PR 22073 `dev sync from qa`
- `fe4265406` 2026-12-14 Merged PR 21874 `reservoir additional US-162896`

---

## Branch set (Core Plus experimental repos, verified in ADO Core Plus)

These repos are the Core Plus experimental line. They are separate from the `fracpro-agile` Core+ DEV/QA ladder.

| Repo | Default / main tip (2026-12-30) | `coreplus-experimental` tip (2026-12-30) |
|---|---|---|
| `experimental-ui` | `035273e` 2026-09-17 Update coreplus-libs resource ref to main after default-branch rename | `45562ee` 2026-09-25 Merge PR 18099 `feature/3dresviewer-parity-14359x` |
| `experimental-server` | `eb9dcb2` 2026-09-17 Switch pipeline trigger + coreplus resource ref to main after default-branch rename | `fd22fb8` 2026-09-25 Merge PR 18101 `feature/3dresviewer-frac-props-143595` |
| `experimental-engine` | `ff6b811` 2026-09-15 Assert all engine-reachable Main_Program_Modes covered (AB#141490) | `712202a` 2026-09-17 Direct pipeline to coreplus-experimental namespace |
| `experimental-libs` | `01a80c3` 2026-09-14 Fix theme init, sidebar whitespace, and prefs envelope for React parity | `d0775bb` 2026-09-25 Merge desktop-shell-parity into coreplus-experimental |

- `coreplus-ui`, `coreplus-server`, `coreplus-engine`, and `coreplus-libs` are empty.
- Ask the tech lead whether the work belongs on `fracpro-agile` Core+ or on this experimental line. Do not PR experimental work into `origin/coreplus/env/*`, and do not PR `fracpro-agile` Core+ work into `experimental-ui`.

---

## Branch set (fracprowebsrv, verified in ADO Fracpro-Classic)

fracprowebsrv keeps one long-lived **environment main** per environment. Feature work is raised as a PR **into that environment main**. Liveplus and MiniFrac backend changes use this ladder. There are no MiniFrac or Core+ heads on this repo.

| Environment | Environment main (PR target) | Tip (2026-12-30) | Tip commit |
|---|---|---|---|
| QA | `liveplus/env/qa/main` | `892e6690` | Merge pull request 22666 from `feat/webhost-ef-migrator` into `liveplus/env/qa/main` (2026-12-30 08:52:32 +0000) |
| UAT | `liveplus/env/uat/main` | `c4e3f109` | Merge pull request 22667 from `feat/webhost-ef-migrator-uat` into `liveplus/env/uat/main` (2026-12-30 08:52:14 +0000) |
| Stage | `liveplus/env/stage/main` | `f5a98a09` | Merge pull request 22668 from `feat/webhost-ef-migrator-stage` into `liveplus/env/stage/main` (2026-12-30 08:52:17 +0000) |
| Production | `liveplus/env/prod/main` | `dc18f5ca` | Merge pull request 22638 from `fix/rt-reanchor-guard-prod` into `liveplus/env/prod/main` (2026-12-29 21:47:53 +0000) |

- Names use slashes and lowercase env tokens: `liveplus/env/qa/main`.
- `liveplus/master` (`afaeafec`, 2025-04-22) is the repo default and is outside the env flow.
- Personal env branches (`liveplus/env/qa/vaibhav`, `liveplus/env/uat/vaibhav`, `liveplus/env/prod/vaibhav`) are work branches, not PR targets.
- The four environment mains have diverged: QA vs UAT 35 / 77, QA vs Stage 120 / 101, QA vs Prod 120 / 119. Never merge one environment main into another.

### Recent first-parent commits (fracprowebsrv)

**QA `liveplus/env/qa/main`**
- `892e6690` 2026-12-30 Merge PR 22666 `feat/webhost-ef-migrator`
- `0355e773` 2026-12-29 Merge PR 22639 `fix/uploaddata-watchdog-flake`
- `2f5c7030` 2026-12-29 Merge PR 22636 `fix/consumer-cov-scope-174750`
- `d0b35ae1` 2026-12-29 Merge PR 22591 `feat/qa-webhost-deploy-pipeline`
- `03101ce8` 2026-12-29 Merge PR 22620 `feat/qa-iis-log-download-174741`

**UAT `liveplus/env/uat/main`**
- `c4e3f109` 2026-12-30 Merge PR 22667 `feat/webhost-ef-migrator-uat`
- `881e6962` 2026-12-29 Merge PR 22612 `feat/uat-deploy-pipelines`
- `c4039b16` 2026-12-29 Merge PR 22599 `liveplus/env/uat/vaibhav`
- `682f5d63` 2026-12-29 Merge PR 22574 rt-reanchor future-shift guards `#174233` `#174234` `#174236`
- `cd8c087a` 2026-12-18 Merge PR 22221 `promo/162349-followups-uat`

**Stage `liveplus/env/stage/main`**
- `f5a98a09` 2026-12-30 Merge PR 22668 `feat/webhost-ef-migrator-stage`
- `8a9ae6f2` 2026-12-29 Merge PR 22617 `feat/stage-deploy-pipelines`
- `8d9ae6bf` 2026-12-29 Merge PR 22575 rt-reanchor future-shift guards `#174233` `#174234` `#174236`
- `384aeba5` 2026-12-18 Merge PR 22217 `fix/downport-stage-030d8a8b-12181447`
- `0ac6fc6c` 2026-12-18 Merge PR 22212 `fix/stage-preserve-ppvanid-171225`

**Prod `liveplus/env/prod/main`**
- `dc18f5ca` 2026-12-29 Merge PR 22638 `fix/rt-reanchor-guard-prod`
- `f6f16dcd` 2026-12-18 Merge PR 22218 `fix/deletewell-prod-171226`
- `5c191903` 2026-12-18 Merge PR 22213 `fix/prod-preserve-ppvanid-171225`
- `78bf02d8` 2026-12-16 Merge PR 22027 `fix/ingest-not-started-170880`
- `667b6e99` 2026-12-15 Merge PR 21974 `fix/well-create-unique-tenant-170603`

Deploy pipelines (`deploy/pipelines/deploy-webhost.yml` and siblings) are **manual** (`trigger: none`). After the PR lands on the matching `liveplus/env/<env>/main`, run the pipeline against that branch.

`Live Plus` / `liveplus-server` still has env mains (`03675e2f` QA 2026-10-05, `01faeefb` UAT, `651430bb` Stage, `c1fed813` preprod 2026-06-30, `92f98c86` prod 2026-06-30). Current Classic backend PRs go to `fracprowebsrv`, not `liveplus-server`, unless the tech lead names `liveplus-server`.

---

## Branch set (scalable-ingest-service, verified in ADO Fracpro-Classic)

scalable-ingest-service does **not** have per-environment mains. One long-lived branch, `main`, holds the code for every environment. Environment is chosen at **pipeline run time**. MiniFrac ingest uses this same `main` + pipeline flow.

| Role | Branch | Tip (2026-12-30) | Tip commit |
|---|---|---|---|
| Default / integration / PR target | `main` | `87ce38c` | Merge pull request 22674 from `fix/si-vansim-tls-test` into `main` (2026-12-30 10:21:06 +0000) |
| Production snapshot (exception) | `release/prod-b9d7613d-kv` | `df1d99e` | Merge pull request 22214 from `fix/prod-preserve-ppvanid-171225` into `release/prod-b9d7613d-kv` (2026-12-18 20:24:03 +0000) |

- `azure-pipelines-scalable-ingest.yml` is **manual** (`trigger: none`) and takes `targetEnvironment`: `dev`, `qa`, `stage`, `uat`, `prod`.
- PR validation (`azure-pipelines-pr.yml`) runs on PRs into `main`.
- `release/prod-b9d7613d-kv` is 29 commits behind `main` and 2 commits ahead. Use it only when the tech lead says production is pinned to that snapshot.

### Recent first-parent commits (scalable-ingest-service `main`)

- `87ce38c` 2026-12-30 Merge PR 22674 `fix/si-vansim-tls-test`
- `3a7fe63` 2026-12-30 Merge PR 22673 `fix/si-test-failfast-regex`
- `27d9ab8` 2026-12-30 Merge PR 22672 `feat/si-pipeline-webhost-parity`
- `90765da` 2026-12-21 Merge PR 22234 `fix/qa-mosquitto-secure-lb`
- `ef9628f` 2026-12-18 Merge PR 22220 `fix/170596-gap-timer`
- `b318447` 2026-12-18 Merge PR 22209 `fix/preserve-ppvanid`

---

## 0. Start development / cut the branch — pull latest, then cut the feature branch

0.1. Before starting work on any new feature or work item, identify the product (Liveplus, MiniFrac, Core+, or Core Plus experimental) and the repo, pull the latest code from the correct base branch, then cut a new feature branch off that pull. First ask which source/base branch to cut from with the card in 0.6a. All development changes go on that feature branch.

0.2. Ask which target environment the work is for (Dev, QA, UAT, Stage or production) if they haven't said. Don't hardcode or guess branch names; resolve the base from the repo's current branches and the tables above. The developer chooses the base on the card in 0.6a.

0.3. **fracpro-agile:** there is no default or recommended base. Never assume `wtt/liveplus/PROD`, `main`, `origin/uat`, `wtt/devlopment/miniFracUat`, or a Core+ branch. If the product is ambiguous, ask Liveplus vs MiniFrac vs Core+ first. MiniFrac UI work uses the MiniFrac card in 0.6a.

0.4. **fracprowebsrv:** there is no default or recommended base. Never assume `liveplus/env/prod/main` or `liveplus/master`. MiniFrac backend uses this same ladder.

0.5. **scalable-ingest-service:** there is no per-environment main. The usual PR target is `main`. Still never assume `main` or `release/prod-b9d7613d-kv` as the source.

0.6. Feature-branch naming and the PR/merge flow remain as defined in sections 1–7.

0.6a. **Ask for the source/base branch with a card; never cut silently.** If the developer hasn't named the source/base branch, always ask which existing source/base branch to cut from, using Cursor's interactive question card (the `AskQuestion` tool). If `AskQuestion` is unavailable, fall back to a numbered plain-text prompt with the same options and a line to type a custom branch name. Never pick the base yourself, never preselect an option, and never label any option as recommended or default.

   - **fracpro-agile Liveplus card:** 1. `wtt/liveplus/QA`; 2. `origin/uat`; 3. `wtt/liveplus/STAGING`; 4. `wtt/liveplus/PROD`; 5. `wtt/liveplus/DEV`; 6. free-text custom branch input. All clickable options are not preselected and have no recommended/default label.
   - **fracpro-agile MiniFrac card:** 1. `wtt/devlopment/miniFracUat`; 2. free-text custom branch input.
   - **fracpro-agile Core+ card:** 1. `origin/coreplus/env/QA-branch/main`; 2. `origin/coreplus/env/dev/main`; 3. free-text custom branch input.
   - **fracprowebsrv card:** 1. `liveplus/env/qa/main`; 2. `liveplus/env/uat/main`; 3. `liveplus/env/stage/main`; 4. `liveplus/env/prod/main`; 5. free-text custom branch input.
   - **scalable-ingest-service card:** 1. `main`; 2. `release/prod-b9d7613d-kv`; 3. free-text custom branch input.
   - **Core Plus experimental card:** 1. `main`; 2. `coreplus-experimental`; 3. free-text custom branch input. Ask which experimental repo first.
   - If the developer already named the source branch, show it on the card as the choice to confirm rather than skipping the question.
   - Check that the chosen branch exists (fetch it), then pull its latest and cut from that commit. If it doesn't exist, say so and show the card again.

0.7. If the developer has mentioned a work item ID, name the branch using the repo convention in 1.3; if not, name it from a short description without an ID. Don't block on or ask for an ID for this step.

0.8. Skip this step only if you're already on this task's feature branch.

## 1. Cut the feature branch

1.1. One feature branch per user story (a task or bug uses its parent story's branch unless the tech lead says otherwise). For a promotion to a higher environment, cut a **new** env-specific branch from that environment's main when the environment lines have diverged.

1.2. Ask for the source/base branch with the card in 0.6a, fetch the latest of the chosen branch and cut the feature branch from it. Any branch the developer names, picks or types is allowed. Never choose a branch yourself.

1.3. Naming (match the repo's current convention; check `git log` / existing heads):
   - **fracpro-agile Liveplus:** `wtt/<short-description>/<ENV>` or `wtt/<short-description>-<workItemId>/<ENV>`, e.g. `wtt/manualjob-remove/QA`, `wtt/Job&ASCII-CodeMove/UAT`. Personal work branches such as `wtt/liveplus/vaibhav_QA` also appear as PR sources.
   - **fracpro-agile MiniFrac:** match recent sources, e.g. `Bug/UAT-POC`, `wtt/development/minifracUat-horner`, `wtt/PlotPrefrences/harman/UAT`.
   - **fracpro-agile Core+:** match recent sources, e.g. `qa/rahul/coreplus`, `dev/rahul/coreplus`, `wtt/corePlus-Bugs/QA`, `corep-live/richa-dev`.
   - **fracprowebsrv fixes:** `fix/<short-description>-<workItemId>` or `bugfix/<short-description>-<workItemId>`. Features: `feat/<short-description>` with env suffix on promotion copies (`-uat`, `-stage`, `-prod`). MiniFrac backend example: `fix/qa-minifrac-datachart`.
   - **scalable-ingest-service:** `fix/<short-description>`, `feat/<id>-<short-description>`, or `bugfix/<short-description>`.
   - **Core Plus experimental:** `feature/<short-description>-<workItemId>` or `fix/<short-description>`.
   - Don't use `US-#162350` style unless the developer asks to continue an existing branch with that name.

1.4. Once the developer picks the base on the card in 0.6a, fetch it, pull its latest and create the feature branch with the name from 1.3. Commit and push only to this branch.

## 2. Promote to QA

### fracpro-agile Liveplus
2.1. Raise a PR from the feature branch **into `wtt/liveplus/QA`**. Recent examples: PR 22596, PR 22482, PR 22397.
2.2. Resolve merge conflicts on the feature branch, never by pushing to `wtt/liveplus/QA`. If a conflict touches someone else's work, ask its owner or the tech lead.
2.3. After a human merges the PR, QA UI builds from `wtt/liveplus/QA` (`azure-pipelines.yml` trigger).

### fracpro-agile MiniFrac
2.3c. MiniFrac UI has no QA branch. Do not PR MiniFrac UI work into `wtt/liveplus/QA`. MiniFrac UI promotions go to UAT in section 3.

### fracpro-agile Core+
2.3a. Raise a PR **into `origin/coreplus/env/QA-branch/main`**. Recent examples: PR 22669 from `qa/rahul/coreplus`, PR 22521 from `wtt/corePlus-Bugs/QA`.
2.3b. After merge, confirm the Core+ QA deploy (`serviceSelection=coreplus-ui`) with the tech lead. The checked-in yaml trigger on that tip is still `wtt/liveplus/QA`.

### fracprowebsrv
2.4. Raise a PR **into `liveplus/env/qa/main`**. After merge, deploy QA from that branch with the matching manual pipeline. MiniFrac backend uses this same target.

### scalable-ingest-service
2.5. Raise a PR **into `main`**. After merge, run the SI pipeline with `targetEnvironment=qa`.

## 3. Promote to UAT

### fracpro-agile Liveplus
3.1. Cut an env-specific branch from the latest `origin/uat` (card in 0.6a), port the QA change, and resolve conflicts on that promotion branch. Don't target the stale `wtt/liveplus/UAT` unless the tech lead says so.
3.2. Raise a PR **into `origin/uat`**. Recent examples: PR 22603 `Wtt/Job&ASCII CodeMove/UAT`, PR 21628 `Wtt/MQTT CodeMove/UAT`.

### fracpro-agile MiniFrac
3.2b. Cut from latest `wtt/devlopment/miniFracUat`, port the change, and PR **into `wtt/devlopment/miniFracUat`**. Recent examples: PR 18619 from `Bug/UAT-POC`, PR 18618 from `wtt/development/minifracUat-horner`. After merge, run the MiniFrac UAT pipeline (`orchestrator-uat`, `agile-poc-ui`).

### fracpro-agile Core+
3.2a. No Core+ UAT branch was found on 2026-12-30. Stop and ask the tech lead for the UAT target.

### fracprowebsrv
3.3. Cut from latest `liveplus/env/uat/main`, port the change, PR **into `liveplus/env/uat/main`**. Don't merge `qa/main` into `uat/main`.

### scalable-ingest-service
3.4. After the change is on `main`, run the SI pipeline with `targetEnvironment=uat`.

## 4. Promote to Stage (pre-prod)

### fracpro-agile Liveplus
4.1. Cut from latest `wtt/liveplus/STAGING`, port the change, PR **into `wtt/liveplus/STAGING`**. Recent examples: PR 22311, PR 21763 `Wtt/MQTT CodeMove/STAGING`. A named movement PR is allowed only when the tech lead asks (example: PR 20186 `staging movement (uat to stage)`).

### fracpro-agile MiniFrac
4.1b. MiniFrac UI has no Stage branch. Ask the tech lead before promoting MiniFrac UI past UAT.

### fracpro-agile Core+
4.1a. No Core+ Stage branch was found. Ask the tech lead.

### fracprowebsrv
4.2. Cut from latest `liveplus/env/stage/main`, port the change, PR **into `liveplus/env/stage/main`**.

### scalable-ingest-service
4.3. Run the SI pipeline with `targetEnvironment=stage` from the agreed `main` commit.

## 5. Production

5.1. Ask the tech lead before cutting or raising a production PR.

### fracpro-agile Liveplus
5.2. Cut from latest `wtt/liveplus/PROD`, port the change, PR **into `wtt/liveplus/PROD`**. Recent examples: PR 22313, PR 21857 `Wtt/MQTT ProdTickets/PROD`.

### fracpro-agile MiniFrac
5.2b. MiniFrac UI has no production branch. Ask the tech lead.

### fracpro-agile Core+
5.2a. No Core+ production branch was found. Ask the tech lead.

### fracprowebsrv
5.3. Cut from latest `liveplus/env/prod/main`, PR **into `liveplus/env/prod/main`**. Examples: PR 22638, PR 22218.

### scalable-ingest-service
5.4. Daily path: change lands on `main`, then run the SI pipeline with `targetEnvironment=prod` from the commit the tech lead names.
5.5. Exception path: if production is pinned to `release/prod-b9d7613d-kv`, cut the hotfix from that branch and PR back into it (example: PR 22214).

## 6. Pull requests

6.1. PR targets:
   - **fracpro-agile Liveplus:** `wtt/liveplus/QA`, `origin/uat`, `wtt/liveplus/STAGING`, `wtt/liveplus/PROD`, or `wtt/liveplus/DEV`, matching the environment.
   - **fracpro-agile MiniFrac:** `wtt/devlopment/miniFracUat`.
   - **fracpro-agile Core+:** `origin/coreplus/env/QA-branch/main` or `origin/coreplus/env/dev/main`. Ask the tech lead for UAT, Stage, or production.
   - **fracprowebsrv:** `liveplus/env/qa/main`, `liveplus/env/uat/main`, `liveplus/env/stage/main`, or `liveplus/env/prod/main`.
   - **scalable-ingest-service:** `main`, except a confirmed prod-snapshot hotfix into `release/prod-b9d7613d-kv`.
   - **Core Plus experimental:** `main` or `coreplus-experimental` on the named experimental repo.
6.2. The PR title references the work item using the repo's existing convention (check `git log`, e.g. `#174233`, `US-#162357`, `#165978`).
6.3. Description: summary of the change, linked work item, test notes and the developer self-check / impact summary. For `fracpro-agile`, also follow `.azuredevops/pull_request_template.md`.
6.4. After creating the PR, tell the user the PR link and its title, source, target and description. Don't approve, complete or merge PRs into environment mains yourself.

## 7. Questions for the developer

The branch questions are the interactive source-branch card (0.6a, always), the target environment if the developer hasn't said (0.2, conditional), which repo if frontend and backend are both in play (conditional), Liveplus vs MiniFrac vs Core+ vs Core Plus experimental if the product is ambiguous (conditional), and a conflict that touches someone else's work (2.2, conditional). Production promotions also need tech-lead confirmation (section 5). After the developer picks the base, proceed with fetch / cut / push of the **feature** branch and then report the exact branch names.

## What this strategy is not

- Not the FracPro-OPS flow (`release_qa` → `unified_qa`, `release_uat` → `unified_uat`, `release_preprod` → `unified_preprod`).
- Not chat-ai (`qa` / `uat` / `preprod` / `prod`).
- Not a license to mix Liveplus, MiniFrac, Core+, and Core Plus experimental targets. MiniFrac UI PRs go to `wtt/devlopment/miniFracUat`. Each product line keeps its own PR targets from the tables above.
- Not a license to merge environment mains into each other. Promotions are env-specific PRs (`fracpro-agile`, `fracprowebsrv`) or pipeline environment selection (`scalable-ingest-service`).
