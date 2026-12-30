#!/usr/bin/env bash
# check-design-gate.sh - S0 DESIGN-CHECK for linqx-dev-loop (v0.3.0): warn-only lookup of the approved design.
#
# Run once at dev-loop start (S0). It never blocks: it always exits 0 (2 only for bad usage).
# It never writes or starts a design doc and never invokes linqx-design-doc.
#
# Usage: check-design-gate.sh <work-item-id> [--design-path <file>] [--parent-story <id>] [--repo-root <dir>] [--out <file>] [--no-fetch]
#   [--waiver-file <request.md>] is accepted for backward compatibility and ignored (there is no gate to waive).
#
# Lookup order for <id> (and then <parent-id> when --parent-story is given):
#   1. --design-path <file>, when given (multi-repo stories).
#   2. The docs/designs branch: git fetch origin docs/designs (unless --no-fetch), then
#      git show origin/docs/designs:docs/designs/<id>/approved.md
#   3. Fallback: docs/designs/<id>/approved.md on the current branch (working tree, then HEAD).
# A candidate counts only when its Status row says Approved, its Judge verdict row says PASS, and its
# Story/Title row names <id> (or <parent-id>).
#
# Output:
#   found:   "DESIGN: found <source>" and, when saved, "SAVED: <file>" (default <repo-root>/.linqx/dev-loop/<work-item>/approved-design.md),
#            then "RESULT: FOUND".
#   missing: "WARNING: No approved design doc found for <id>; results may be impacted." then "RESULT: WARNING".
# Exit codes: 0 always (found or warning), 2 usage error.
# Bash 3.2 compatible (macOS default bash + Linux bash).
set -u

work_item=""
design_path=""
parent_story=""
repo_root="."
out_file=""
do_fetch="yes"

usage() { echo "Usage: check-design-gate.sh <work-item-id> [--design-path <file>] [--parent-story <id>] [--repo-root <dir>] [--out <file>] [--no-fetch]" >&2; exit 2; }

while [ $# -gt 0 ]; do
  case "$1" in
    --design-path)  design_path="${2:-}"; [ -n "$design_path" ] || usage; shift 2 ;;
    --parent-story) parent_story="${2:-}"; [ -n "$parent_story" ] || usage; shift 2 ;;
    --repo-root)    repo_root="${2:-}"; [ -n "$repo_root" ] || usage; shift 2 ;;
    --out)          out_file="${2:-}"; [ -n "$out_file" ] || usage; shift 2 ;;
    --no-fetch)     do_fetch="no"; shift ;;
    --waiver-file)  shift 2 || usage ;;
    -h|--help)      usage ;;
    -*)
      echo "Unknown option: $1" >&2; usage ;;
    *)
      if [ -z "$work_item" ]; then work_item="$1"; shift; else echo "Unexpected argument: $1" >&2; usage; fi ;;
  esac
done

[ -n "$work_item" ] || usage
[ -n "$out_file" ] || out_file="$repo_root/.linqx/dev-loop/$work_item/approved-design.md"

tmp="$(mktemp 2>/dev/null || echo "${TMPDIR:-/tmp}/linqx-design-check.$$")"
trap 'rm -f "$tmp"' EXIT

# valid <id>: the candidate in $tmp is an approved, Judge-passed design for <id> (or the parent).
valid() {
  local status_row judge_row id_rows
  status_row="$(grep -E '^\|[[:space:]]*Status[[:space:]]*\|' "$tmp" | head -n 1 || true)"
  case "$status_row" in *Approved*) ;; *) return 1 ;; esac
  judge_row="$(grep -E '^\|[[:space:]]*Judge verdict[[:space:]]*\|' "$tmp" | head -n 1 || true)"
  case "$judge_row" in *PASS*) ;; *) return 1 ;; esac
  id_rows="$(grep -E '^\|[[:space:]]*(Story|Title)[[:space:]]*\|' "$tmp" || true)"
  case "$id_rows" in *"$1"*) return 0 ;; esac
  if [ -n "$parent_story" ]; then case "$id_rows" in *"$parent_story"*) return 0 ;; esac; fi
  return 1
}

found_source=""
try_branch() { # try_branch <id>
  if git -C "$repo_root" show "origin/docs/designs:docs/designs/$1/approved.md" > "$tmp" 2>/dev/null && valid "$1"; then
    found_source="origin/docs/designs:docs/designs/$1/approved.md"; return 0
  fi
  return 1
}
try_current() { # try_current <id>
  if [ -f "$repo_root/docs/designs/$1/approved.md" ]; then
    cat "$repo_root/docs/designs/$1/approved.md" > "$tmp"
    if valid "$1"; then found_source="$repo_root/docs/designs/$1/approved.md (current branch)"; return 0; fi
  fi
  if git -C "$repo_root" show "HEAD:docs/designs/$1/approved.md" > "$tmp" 2>/dev/null && valid "$1"; then
    found_source="HEAD:docs/designs/$1/approved.md (current branch)"; return 0
  fi
  return 1
}

if [ -n "$design_path" ]; then
  if [ -f "$design_path" ]; then
    cat "$design_path" > "$tmp"
    if valid "$work_item"; then found_source="$design_path (--design-path)"; fi
  fi
fi

if [ -z "$found_source" ] && [ "$do_fetch" = "yes" ]; then
  GIT_TERMINAL_PROMPT=0 git -C "$repo_root" fetch -q origin docs/designs >/dev/null 2>&1 || true
fi

if [ -z "$found_source" ]; then try_branch "$work_item" || true; fi
if [ -z "$found_source" ] && [ -n "$parent_story" ]; then try_branch "$parent_story" || true; fi
if [ -z "$found_source" ]; then try_current "$work_item" || true; fi
if [ -z "$found_source" ] && [ -n "$parent_story" ]; then try_current "$parent_story" || true; fi

if [ -n "$found_source" ]; then
  echo "DESIGN: found $found_source"
  if mkdir -p "$(dirname "$out_file")" 2>/dev/null && cp "$tmp" "$out_file" 2>/dev/null; then
    echo "SAVED: $out_file"
  else
    echo "NOTE: could not save a local copy to $out_file; read the design from $found_source"
  fi
  echo "RESULT: FOUND"
  exit 0
fi

echo "WARNING: No approved design doc found for $work_item; results may be impacted."
echo "RESULT: WARNING"
exit 0
