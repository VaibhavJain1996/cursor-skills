#!/usr/bin/env bash
# check-design-gate.sh - deterministic S0 DESIGN-GATE validator for linqx-dev-loop (v0.2.0).
# Usage: check-design-gate.sh <work-item-id> [--design-path <file>] [--parent-story <id>] [--waiver-file <request.md>] [--repo-root <dir>]
# Exit codes: 0 PASS, 1 FAIL (blocked), 2 usage error.
# Bash 3.2 compatible (macOS default bash + Linux bash).
set -u

work_item=""
design_path=""
parent_story=""
waiver_file=""
repo_root="."

usage() { echo "Usage: check-design-gate.sh <work-item-id> [--design-path <file>] [--parent-story <id>] [--waiver-file <request.md>] [--repo-root <dir>]" >&2; exit 2; }

while [ $# -gt 0 ]; do
  case "$1" in
    --design-path)  design_path="${2:-}"; [ -n "$design_path" ] || usage; shift 2 ;;
    --parent-story) parent_story="${2:-}"; [ -n "$parent_story" ] || usage; shift 2 ;;
    --waiver-file)  waiver_file="${2:-}"; [ -n "$waiver_file" ] || usage; shift 2 ;;
    --repo-root)    repo_root="${2:-}"; [ -n "$repo_root" ] || usage; shift 2 ;;
    -h|--help)      usage ;;
    -*)
      echo "Unknown option: $1" >&2; usage ;;
    *)
      if [ -z "$work_item" ]; then work_item="$1"; shift; else echo "Unexpected argument: $1" >&2; usage; fi ;;
  esac
done

[ -n "$work_item" ] || usage

# 1. Check explicit human waiver (trivial <=1-file bugfix) if --waiver-file provided.
if [ -n "$waiver_file" ] && [ -f "$waiver_file" ]; then
  wline="$(grep -E '^DESIGN_GATE_WAIVER:[[:space:]]*APPROVED_BY=[^[:space:]]+[[:space:]]+REASON=.+' "$waiver_file" | head -n 1 || true)"
  if [ -n "$wline" ]; then
    wby="$(printf '%s' "$wline" | sed 's/^DESIGN_GATE_WAIVER:[[:space:]]*APPROVED_BY=//; s/[[:space:]].*$//')"
    wby_low="$(printf '%s' "$wby" | tr '[:upper:]' '[:lower:]')"
    case "$wby_low" in
      ""|none|agent|ai|auto|bot|claude|cursor|grok)
        echo "FAIL: DESIGN_GATE_WAIVER has invalid APPROVED_BY ($wby); must be an explicit human approver." >&2
        exit 1
        ;;
      *)
        echo "OK:   S0 DESIGN-GATE waived by human ($wby) via $waiver_file"
        echo "RESULT: PASS (WAIVER)"
        exit 0
        ;;
    esac
  fi
fi

# 2. Locate approved design file.
resolved_file=""
resolved_id="$work_item"
if [ -n "$design_path" ]; then
  if [ -f "$design_path" ]; then
    resolved_file="$design_path"
  else
    echo "FAIL: --design-path not found: $design_path. Run linqx-design-doc first." >&2
    exit 1
  fi
else
  if [ -f "$repo_root/docs/designs/$work_item/approved.md" ]; then
    resolved_file="$repo_root/docs/designs/$work_item/approved.md"; resolved_id="$work_item"
  elif [ -f "$repo_root/.linqx/design/$work_item/approved.md" ]; then
    resolved_file="$repo_root/.linqx/design/$work_item/approved.md"; resolved_id="$work_item"
  elif [ -n "$parent_story" ] && [ -f "$repo_root/docs/designs/$parent_story/approved.md" ]; then
    resolved_file="$repo_root/docs/designs/$parent_story/approved.md"; resolved_id="$parent_story"
  elif [ -n "$parent_story" ] && [ -f "$repo_root/.linqx/design/$parent_story/approved.md" ]; then
    resolved_file="$repo_root/.linqx/design/$parent_story/approved.md"; resolved_id="$parent_story"
  fi
fi

if [ -z "$resolved_file" ]; then
  echo "FAIL: S0 DESIGN-GATE blocked — no approved design found for work item $work_item." >&2
  echo "      Checked: docs/designs/$work_item/approved.md and .linqx/design/$work_item/approved.md" >&2
  echo "      Run linqx-design-doc (get JUDGE_VERDICT: PASS + human approval), pass --design-path / --parent-story, or record an explicit human DESIGN_GATE_WAIVER." >&2
  exit 1
fi

fails=0
bad() { echo "FAIL: $1" >&2; fails=$((fails + 1)); }
pass() { echo "OK:   $1"; }

pass "approved design located: $resolved_file"

# 3. Validate headers in approved.md: Status Approved, Judge verdict PASS, matching work item ID.
status_row="$(grep -E '^\|[[:space:]]*Status[[:space:]]*\|' "$resolved_file" | head -n 1 || true)"
case "$status_row" in
  *Approved*) pass "Status row is Approved" ;;
  *) bad "Status row is not Approved in $resolved_file (got: ${status_row:-<none>})" ;;
esac

judge_row="$(grep -E '^\|[[:space:]]*Judge verdict[[:space:]]*\|' "$resolved_file" | head -n 1 || true)"
case "$judge_row" in
  *PASS*) pass "Judge verdict row is PASS" ;;
  *) bad "Judge verdict row does not contain PASS in $resolved_file (got: ${judge_row:-<none>})" ;;
esac

id_rows="$(grep -E '^\|[[:space:]]*(Story|Title)[[:space:]]*\|' "$resolved_file" || true)"
id_matched=0
case "$id_rows" in
  *"$work_item"*) id_matched=1 ;;
esac
if [ "$id_matched" -eq 0 ] && [ -n "$parent_story" ]; then
  case "$id_rows" in
    *"$parent_story"*) id_matched=1 ;;
  esac
fi
if [ "$id_matched" -eq 1 ]; then
  pass "Story/Title matches work item ($work_item${parent_story:+ / parent $parent_story})"
else
  bad "Story/Title in $resolved_file does not match work item $work_item${parent_story:+ or parent $parent_story}"
fi

# 4. Run linqx-design-doc check-design.sh --approved if reachable.
here="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
check_script="${LINQX_DESIGN_DOC_CHECK:-}"
if [ -z "$check_script" ]; then
  cand="$here/../../../../linqx-design-doc/skills/linqx-design-doc/scripts/check-design.sh"
  [ -f "$cand" ] && check_script="$cand"
fi
if [ -n "$check_script" ] && [ -f "$check_script" ]; then
  if bash "$check_script" --approved "$resolved_file" >/dev/null 2>&1; then
    pass "check-design.sh --approved passed"
  else
    bad "check-design.sh --approved failed on $resolved_file"
  fi
fi

# 5. Anti-forgery check on local .linqx/design/<resolved-id>/status.md if present.
local_design_dir="$repo_root/.linqx/design/$resolved_id"
if [ -f "$local_design_dir/status.md" ]; then
  st_status="$(grep -E '^STATUS:' "$local_design_dir/status.md" | head -n 1 | sed 's/^STATUS:[[:space:]]*//; s/[[:space:]]*$//')"
  st_by="$(grep -E '^APPROVED_BY:' "$local_design_dir/status.md" | head -n 1 | sed 's/^APPROVED_BY:[[:space:]]*//; s/[[:space:]]*$//')"
  st_by_low="$(printf '%s' "$st_by" | tr '[:upper:]' '[:lower:]')"
  st_jv="$(grep -E '^JUDGE_VERDICT:' "$local_design_dir/status.md" | head -n 1 | sed 's/^JUDGE_VERDICT:[[:space:]]*//; s/[[:space:]]*$//')"
  st_wi="$(grep -E '^WORK_ITEM:' "$local_design_dir/status.md" | head -n 1 | sed 's/^WORK_ITEM:[[:space:]]*//; s/[[:space:]]*$//')"
  [ "$st_status" = "APPROVED" ] && pass "status.md STATUS is APPROVED" || bad "status.md STATUS is not APPROVED (got: ${st_status:-<none>})"
  if [ -n "$st_by_low" ] && [ "$st_by_low" != "none" ]; then pass "status.md APPROVED_BY is $st_by"; else bad "status.md APPROVED_BY is missing or none"; fi
  [ "$st_jv" = "PASS" ] && pass "status.md JUDGE_VERDICT is PASS" || bad "status.md JUDGE_VERDICT is not PASS (got: ${st_jv:-<none>})"
  if [ "$st_wi" = "$work_item" ] || { [ -n "$parent_story" ] && [ "$st_wi" = "$parent_story" ]; }; then
    pass "status.md WORK_ITEM matches ($st_wi)"
  else
    bad "status.md WORK_ITEM ($st_wi) does not match $work_item${parent_story:+ or $parent_story}"
  fi
fi

# 6. Local judge-report.md check if present under .linqx/design/<resolved-id>/review-*/judge-report.md.
latest_jr=""
for jr in "$local_design_dir"/review-*/judge-report.md; do
  [ -f "$jr" ] && latest_jr="$jr"
done
if [ -n "$latest_jr" ]; then
  if grep -qE '^JUDGE_VERDICT:[[:space:]]*PASS' "$latest_jr"; then
    pass "local judge-report.md has JUDGE_VERDICT: PASS ($latest_jr)"
  else
    bad "local judge-report.md does not have JUDGE_VERDICT: PASS ($latest_jr)"
  fi
fi

if [ "$fails" -eq 0 ]; then echo "RESULT: PASS"; exit 0; fi
echo "RESULT: FAIL ($fails) — run linqx-design-doc before starting linqx-dev-loop." >&2
exit 1
