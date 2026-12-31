#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
# S0 DESIGN-CHECK (warn-only): check-design-gate.sh looks up docs/designs/<id>/approved.md on the docs/designs
# branch (fallback: the current branch), saves a local copy when found, warns when missing, and always exits 0.
# pr-preflight.sh has no design check.

GATE="$SK/scripts/check-design-gate.sh"

mk_doc() {
  local dest="$1" id="$2" status="$3" jv="$4"
  mkdir -p "$(dirname "$dest")"
  cat > "$dest" <<EOFDOC
Change summary (v0.1, 28 Dec 2026): test doc.

| Field | Value |
|---|---|
| Title | Story ($id) |
| Story | $id (User Story, Active, rev 1) |
| Codebase | frac-pro-ops @ abc1234 (committed 28 Dec 2026) |
| Section packs | backend-service |
| Judge verdict | $jv |
| Status | $status |

## Delta summary
- frac-pro-ops: fixture approved design. Initial draft (v0.1).

## 1. Goals / Non-goals
## Open questions
None.
EOFDOC
}

# mk_designs_remote <dir>: a working repo whose origin has a docs/designs branch holding
# docs/designs/164772/approved.md (approved, Judge PASS). The working clone is on a feature branch without it.
mk_designs_remote() {
  local root="$1"
  git_quiet_init "$root/origin"
  echo base > "$root/origin/README.md"; git -C "$root/origin" add README.md; git -C "$root/origin" commit -q -m base
  git -C "$root/origin" checkout -q -b docs/designs
  mk_doc "$root/origin/docs/designs/164772/approved.md" 164772 "Approved, **v0.1**" "PASS (round 1, 28 Dec 2026)"
  git -C "$root/origin" add docs; git -C "$root/origin" commit -q -m 'approved design 164772'
  git -C "$root/origin" checkout -q -b feature-branch HEAD~1
  git clone -q "$root/origin" "$root/work" 2>/dev/null
  git -C "$root/work" checkout -q feature-branch 2>/dev/null || git -C "$root/work" checkout -q -b feature-branch origin/feature-branch
}

WARN='WARNING: No approved design doc found for 164772; results may be impacted.'

# 1. Missing everywhere -> warning, exit 0
t="$(mk_tmp)"
out="$(bash "$GATE" 164772 --repo-root "$t" 2>&1)"; rc=$?
assert_eq "missing design exits 0 (warn-only)" 0 "$rc"
assert_contains "missing design prints the warning" "$out" "$WARN"
assert_not_contains() { case "$2" in *"$3"*) fail "$1" "unexpected: $3" ;; *) ok "$1" ;; esac; }
assert_not_contains "missing design never says run linqx-design-doc" "$out" "linqx-design-doc"

# 2. Approved doc on the origin docs/designs branch -> found, saved locally, exit 0
root="$(mk_tmp)"
mk_designs_remote "$root"
[ ! -f "$root/work/docs/designs/164772/approved.md" ] && ok "fixture: design not on the working branch" || fail "fixture: design not on the working branch"
out="$(bash "$GATE" 164772 --repo-root "$root/work" 2>&1)"; rc=$?
assert_eq "design on docs/designs branch exits 0" 0 "$rc"
assert_contains "design on docs/designs branch is found there" "$out" "DESIGN: found origin/docs/designs:docs/designs/164772/approved.md"
assert_file_exists "design on docs/designs branch is saved locally" "$root/work/.linqx/dev-loop/164772/approved-design.md"
assert_file_contains "saved copy is the approved design" "$root/work/.linqx/dev-loop/164772/approved-design.md" "| Status | Approved"

# 3. Child task with --parent-story finds the parent's design on docs/designs
out="$(bash "$GATE" 164999 --parent-story 164772 --repo-root "$root/work" 2>&1)"; rc=$?
assert_eq "child task with --parent-story exits 0" 0 "$rc"
assert_contains "child task with --parent-story finds the parent design" "$out" "docs/designs/164772/approved.md"

# 4. Fallback: current branch working tree
t2="$(mk_tmp)"
mk_doc "$t2/docs/designs/164772/approved.md" 164772 "Approved, **v0.1**" "PASS (round 1, 28 Dec 2026)"
out="$(bash "$GATE" 164772 --repo-root "$t2" 2>&1)"; rc=$?
assert_eq "current-branch fallback exits 0" 0 "$rc"
assert_contains "current-branch fallback is used" "$out" "(current branch)"

# 5. Not approved / Judge not PASS / wrong ID on the current branch -> warning, exit 0
for case_ in "Draft, **v0.1**|PENDING|164772|draft-only" "Approved, **v0.1**|PENDING|164772|unjudged" "Approved, **v0.1**|FAIL (round 5)|164772|Judge FAIL" "Approved, **v0.1**|PASS (round 1)|999999|wrong ID"; do
  IFS='|' read -r st jv id label <<< "$case_"
  t3="$(mk_tmp)"
  mk_doc "$t3/docs/designs/164772/approved.md" "$id" "$st" "$jv"
  out="$(bash "$GATE" 164772 --repo-root "$t3" 2>&1)"; rc=$?
  assert_eq "$label doc exits 0 (warn-only)" 0 "$rc"
  assert_contains "$label doc prints the warning" "$out" "$WARN"
done

# 6. --design-path (multi-repo) is honoured
out="$(bash "$GATE" 164772 --repo-root "$(mk_tmp)" --design-path "$t2/docs/designs/164772/approved.md" 2>&1)"; rc=$?
assert_eq "--design-path exits 0" 0 "$rc"
assert_contains "--design-path is used" "$out" "(--design-path)"

# 7. Legacy --waiver-file is accepted and ignored
printf "DESIGN_GATE_WAIVER: APPROVED_BY=agent REASON=self\n" > "$t2/req.md"
out="$(bash "$GATE" 164772 --repo-root "$t2" --waiver-file "$t2/req.md" 2>&1)"; rc=$?
assert_eq "legacy --waiver-file exits 0" 0 "$rc"

# 8. Usage error still exits 2
bash "$GATE" >/dev/null 2>&1; rc=$?
assert_eq "missing work item id exits 2" 2 "$rc"

# 9. pr-preflight.sh has no design check: passes with no approved design and prints no design warning
mk_pf_repo frac-pro-ops
rm -f docs/designs/164772/approved.md
run_pf frac-pro-ops --target-branch release_qa
assert_eq "pr-preflight passes without approved design (exit 0)" 0 "$RC"
assert_not_contains "pr-preflight prints no design warning" "$OUT$ERR" "approved design doc"
assert_not_contains "pr-preflight prints no DESIGN-GATE text" "$OUT$ERR" "DESIGN-GATE"
grep -q 'check-design-gate' "$SK/scripts/pr-preflight.sh" && fail "pr-preflight.sh does not call check-design-gate.sh" || ok "pr-preflight.sh does not call check-design-gate.sh"

# 10. Skill text: warning only at start, never writes a design doc
S="$SK/SKILL.md"
assert_file_contains "SKILL: missing design is a warning" "$S" "No approved design doc found for <id>; results may be impacted."
assert_file_lacks "SKILL: no mandatory S0 DESIGN-GATE" "$S" "S0 DESIGN-GATE"
assert_file_lacks "hook: no mandatory S0 DESIGN-GATE" "$PLUGIN_ROOT/hooks/session-start.sh" "S0 DESIGN-GATE"
assert_file_lacks "rule: no mandatory S0 DESIGN-GATE" "$PLUGIN_ROOT/rules/linqx-dev-loop.mdc" "S0 DESIGN-GATE"
assert_file_lacks "judge: no waiver requirement" "$SK/roles/judge.md" "DESIGN_GATE_WAIVER"
assert_file_lacks "SKILL S2: no design commit on the feature branch" "$S" ".linqx/design/<work-item>/approved.md"

finish
