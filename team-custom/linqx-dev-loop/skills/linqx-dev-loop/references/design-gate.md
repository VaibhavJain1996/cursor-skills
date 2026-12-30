# S0 DESIGN-CHECK (linqx-dev-loop v0.3.0): look up the approved design, warn if missing, continue

`S0 DESIGN-CHECK` runs once, at dev-loop start, before `S1 REQUEST`. It is a **lookup with a warning, never a stop**. An approved design doc is a prerequisite that improves results, but it is not required to start development.

**The dev loop never writes, drafts or starts a design doc, and never invokes `linqx-design-doc`.** Design docs are written only by `linqx-design-doc`, and only when a developer explicitly asks for one. Approved docs are published on the `docs/designs` branch.

## 1. Look up the approved design
Run `bash <LINQX_DEV_LOOP_ROOT>/skills/linqx-dev-loop/scripts/check-design-gate.sh <work-item-id> [--parent-story <parent-id>] [--design-path <file>]`. It always exits 0 (2 only for bad usage).

It looks, in this order, for `<work-item-id>` (then `<parent-id>` when the loop runs on a child Task or Bug and `--parent-story` is given):
1. `--design-path <file>`, when the developer gave an explicit path (e.g. a multi-repo story).
2. The `docs/designs` branch: `git fetch origin docs/designs`, then `git show origin/docs/designs:docs/designs/<id>/approved.md`.
3. Fallback: `docs/designs/<id>/approved.md` on the current branch.

A candidate counts only if its `Status` row says `Approved`, its `Judge verdict` row says `PASS`, and its `Story`/`Title` row names the work item (or its parent).

## 2. If found
- The script prints `DESIGN: found <source>` and saves a local copy to `.linqx/dev-loop/<work-item>/approved-design.md` (`SAVED: <path>`).
- Use that copy as the design input: set `{{DESIGN_POINTERS}}` to it for the Builder and the Judge.

## 3. If missing
- The script prints exactly: `WARNING: No approved design doc found for <id>; results may be impacted.`
- Show that warning to the developer once, at start, and **continue** with `S1 REQUEST`. Do not stop, do not ask the developer to get a design doc written, and do not write one.
- Set `{{DESIGN_POINTERS}}` to `none`; the Builder and Judge work from `request.md`.

## 4. Only at start
The warning appears only at dev-loop start. `scripts/pr-preflight.sh` has no design check: it neither warns about nor blocks on a missing design doc. On resume, don't repeat the lookup unless the progress file shows setup never got past S0.
