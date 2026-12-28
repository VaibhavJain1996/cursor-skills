#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"

GATE="$SK/scripts/check-design-gate.sh"

mk_doc() {
  local dest="$1" id="$2" status="$3" jv="$4"
  mkdir -p "$(dirname "$dest")"
  cat > "$dest" <<EOF
Change summary (v0.1, 28 Dec 2026): test doc.

| Field | Value |
|---|---|
| Title | Story ($id) |
| Story | $id (User Story, Active, rev 1) |
| Codebase | frac-pro-ops @ `abc1234` (`origin/unified_production`, committed 28 Dec 2026, pin_reason: default) |
| Section packs | backend-service |
| Judge verdict | $jv |
| Status | $status |

## Delta summary
- frac-pro-ops: fixture approved design. Initial draft (v0.1).

## 1. Goals / Non-goals
## 2. Current state (with evidence)
See `Foo.java` L1-5.
## 3. Architectural boundary
Not applicable.
## 4. Detailed design
## 5. Component-by-component change list
## 6. Testing, rollout & backward compatibility
## 7. Effort estimate proposal (AI-assisted, not an ADO estimate)
Proposal only, not an ADO estimate. Assumes linqx-dev-loop AI execution.
## Open questions
None.
EOF
}

# 1. Missing design -> exit 1
t="$(mk_tmp)"
bash "$GATE" 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "missing approved design fails (exit 1)" 1 "$rc"

# 2. Draft-only (Status Draft, Judge PENDING) -> exit 1
mk_doc "$t/docs/designs/164772/approved.md" 164772 "Draft, **v0.1**" "PENDING"
bash "$GATE" 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "draft-only fails (exit 1)" 1 "$rc"

# 3. Approved without Judge PASS -> exit 1
mk_doc "$t/docs/designs/164772/approved.md" 164772 "Approved, **v0.1**" "PENDING"
bash "$GATE" 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "unjudged approved doc fails (exit 1)" 1 "$rc"

# 4. Approved with Judge FAIL -> exit 1
mk_doc "$t/docs/designs/164772/approved.md" 164772 "Approved, **v0.1**" "FAIL (round 5, 28 Dec 2026)"
bash "$GATE" 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "Judge FAIL doc fails (exit 1)" 1 "$rc"

# 5. Wrong work-item ID -> exit 1
mk_doc "$t/docs/designs/164772/approved.md" 999999 "Approved, **v0.1**" "PASS (round 1, 28 Dec 2026)"
bash "$GATE" 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "mismatched work-item ID fails (exit 1)" 1 "$rc"

# 6. Valid docs/designs/<id>/approved.md -> exit 0
mk_doc "$t/docs/designs/164772/approved.md" 164772 "Approved, **v0.1**" "PASS (round 1, 28 Dec 2026)"
bash "$GATE" 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "valid docs/designs/<id>/approved.md passes (exit 0)" 0 "$rc"

# 7. Forged APPROVED_BY: none in .linqx/design/<id>/status.md -> exit 1
t2="$(mk_tmp)"
mk_doc "$t2/.linqx/design/164772/approved.md" 164772 "Approved, **v0.1**" "PASS (round 1, 28 Dec 2026)"
cat > "$t2/.linqx/design/164772/status.md" <<EOF
WORK_ITEM: 164772
STATUS: APPROVED
JUDGE_VERDICT: PASS
APPROVED_BY: none
EOF
bash "$GATE" 164772 --repo-root "$t2" >/dev/null 2>&1; rc=$?
assert_eq "forged APPROVED_BY: none fails (exit 1)" 1 "$rc"

# 8. Valid .linqx/design/<id>/approved.md + status.md + judge-report.md PASS -> exit 0
cat > "$t2/.linqx/design/164772/status.md" <<EOF
WORK_ITEM: 164772
STATUS: APPROVED
JUDGE_VERDICT: PASS
APPROVED_BY: Rishabh Suri
EOF
mkdir -p "$t2/.linqx/design/164772/review-v0.1"
printf "JUDGE_VERDICT: PASS\nROUND: 1\nFAIL_IDS: none\nNEEDS_DIAGNOSIS: no\n" > "$t2/.linqx/design/164772/review-v0.1/judge-report.md"
bash "$GATE" 164772 --repo-root "$t2" >/dev/null 2>&1; rc=$?
assert_eq "valid .linqx/design/<id>/approved.md + status.md + judge-report.md passes (exit 0)" 0 "$rc"

# 9. Local judge-report.md FAIL blocks even if approved.md claims PASS -> exit 1
printf "JUDGE_VERDICT: FAIL\nROUND: 2\nFAIL_IDS: F1[REQ_FIDELITY]\nNEEDS_DIAGNOSIS: yes\n" > "$t2/.linqx/design/164772/review-v0.1/judge-report.md"
bash "$GATE" 164772 --repo-root "$t2" >/dev/null 2>&1; rc=$?
assert_eq "local judge-report.md FAIL blocks (exit 1)" 1 "$rc"

# 10. Multi-repo --design-path -> exit 0
t3="$(mk_tmp)"
bash "$GATE" 164772 --repo-root "$t3" --design-path "$t/docs/designs/164772/approved.md" >/dev/null 2>&1; rc=$?
assert_eq "multi-repo --design-path passes (exit 0)" 0 "$rc"

# 11. Child Task/Bug with --parent-story -> exit 0
bash "$GATE" 164999 --parent-story 164772 --repo-root "$t" >/dev/null 2>&1; rc=$?
assert_eq "child task with --parent-story passes (exit 0)" 0 "$rc"

# 12. Trivial bugfix waiver: self-granted agent waiver fails, human waiver passes
printf "DESIGN_GATE_WAIVER: APPROVED_BY=agent REASON=self\n" > "$t3/req-bad.md"
bash "$GATE" 164772 --repo-root "$t3" --waiver-file "$t3/req-bad.md" >/dev/null 2>&1; rc=$?
assert_eq "self-granted agent waiver fails (exit 1)" 1 "$rc"
printf "DESIGN_GATE_WAIVER: APPROVED_BY=Rishabh REASON=1-line typo fix\n" > "$t3/req-ok.md"
bash "$GATE" 164772 --repo-root "$t3" --waiver-file "$t3/req-ok.md" >/dev/null 2>&1; rc=$?
assert_eq "explicit human waiver passes (exit 0)" 0 "$rc"

# 13. pr-preflight.sh blocks (exit 3) when approved design is missing
mk_pf_repo frac-pro-ops
rm -f docs/designs/164772/approved.md
run_pf frac-pro-ops --target-env qa
assert_eq "pr-preflight blocks without approved design (exit 3)" 3 "$RC"

finish
