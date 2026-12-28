# S0 DESIGN-GATE Protocol (linqx-dev-loop v0.2.0)

`S0 DESIGN-GATE` is a **mandatory deterministic gate** that runs before `S1 REQUEST` and `S2 BRANCH`, and is re-checked inside `scripts/pr-preflight.sh` before any PR push. No work item may enter the dev loop or open a PR without an approved, Judge-verified design from `linqx-design-doc` (or an explicit human-approved trivial-bugfix waiver).

## 1. Where `S0 DESIGN-GATE` looks for the approved design
Run `bash <LINQX_DEV_LOOP_ROOT>/skills/linqx-dev-loop/scripts/check-design-gate.sh <work-item-id> [options]`:
1. `docs/designs/<work-item>/approved.md` (already committed on the branch / main / design branch).
2. `.linqx/design/<work-item>/approved.md` (written by `linqx-design-doc` Step 7 before the feature branch exists — resolves the Step 7 / `S0` / `S2 BRANCH` chicken-and-egg).
3. `--design-path <path>`: explicit path for **multi-repo stories** (e.g., `chat-ai` pointing to `frac-pro-ops`'s `approved.md`).
4. `--parent-story <parent-id>`: when `linqx-dev-loop` is invoked on a **child Task or Bug ID** whose design was approved under its parent User Story ID, also checks `docs/designs/<parent-id>/approved.md` and `.linqx/design/<parent-id>/approved.md`.

## 2. What `check-design-gate.sh` validates
- **Document headers:** `Status` row contains `Approved`, `Judge verdict` row contains `PASS`, and `Story` or `Title` row matches `<work-item-id>` (or `<parent-id>`).
- **Structure validator:** when `linqx-design-doc`'s `scripts/check-design.sh` is reachable (sibling plugin or `LINQX_DESIGN_DOC_CHECK`), runs `check-design.sh --approved <approved.md>` and requires exit 0.
- **Anti-forgery local metadata checks** (when `.linqx/design/<resolved-id>/status.md` exists):
  - `STATUS: APPROVED`
  - `APPROVED_BY:` present and **not** `none`
  - `JUDGE_VERDICT: PASS`
  - `WORK_ITEM:` matches `<work-item-id>` (or `<parent-id>`)
- **Local Judge report check** (when `.linqx/design/<resolved-id>/review-*/judge-report.md` exists):
  - Latest `judge-report.md` contains `JUDGE_VERDICT: PASS`.

## 3. Resolving the `S0` / `S2 BRANCH` chicken-and-egg
- `S0 DESIGN-GATE` runs **before** `S2 BRANCH` creates the feature branch, so it accepts `.linqx/design/<work-item>/approved.md` (or `docs/designs/<work-item>/approved.md` on the current branch/main).
- At **`S2 BRANCH`**, right after cutting the new feature branch (and before recording `S3 BASE`), if the approved design came from `.linqx/design/<work-item>/approved.md` and `docs/designs/<work-item>/approved.md` does not yet exist on the branch, copy `.linqx/design/<work-item>/approved.md` → `docs/designs/<work-item>/approved.md` and commit it on the feature branch.

## 4. Explicit lightweight waiver (trivial ≤1-file bugfixes ONLY)
- For a trivial ≤1-file bugfix (typo, one-line null guard, config tweak), the developer may explicitly waive `linqx-design-doc`.
- **Never self-grant a waiver.** Only when the developer explicitly approves the waiver in chat, record this exact line in `.linqx/dev-loop/<work-item>/request.md` (and note it in `progress.md`):
  ```
  DESIGN_GATE_WAIVER: APPROVED_BY=<developer-name> REASON=<short reason>
  ```
- `check-design-gate.sh --waiver-file <request.md>` accepts the waiver only when `APPROVED_BY` is a real human name (never `none`, `agent`, `ai`, `auto`, or `bot`).

## 5. On gate failure
- Stop before `S1 REQUEST` / `S2 BRANCH`. Tell the developer the exact failure reason from `check-design-gate.sh` and direct them to run **`linqx-design-doc`** first (or explicitly grant a trivial-bugfix waiver if applicable).
