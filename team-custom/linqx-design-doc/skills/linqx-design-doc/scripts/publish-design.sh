#!/usr/bin/env bash
# publish-design.sh - linqx-design-doc Step 7 publish (v0.3.0).
# Publishes the approved design to docs/designs/<story-id>/approved.md on the docs-only branch docs/designs
# of the target repo, using a temporary detached git worktree so the developer's working branch is never
# switched or dirtied. Never commits the design to a feature branch. Never force-pushes. Never creates
# the docs/designs branch. Never writes to ADO: it prints the ADO attachment step for the agent.
#
# Usage: publish-design.sh <story-id> [--repo-root <dir>] [--approved-file <file>] [--remote <name>] [--dry-run]
#   <story-id>        digits only (e.g. 149971)
#   --approved-file   default <repo-root>/.linqx/design/<story-id>/approved.md
#   --remote          default origin
#   --dry-run         validate, fetch and show what would be committed; no commit, no push
#
# Output lines: PUBLISH: <result>, COMMIT: <sha>, ADO_ATTACH: <step>, RESULT: <PUBLISHED|UNCHANGED|DRY_RUN|FAILED>
# Exit codes: 0 published / unchanged / dry-run ok, 1 failed (local approved.md kept), 2 usage error.
# Bash 3.2 compatible (macOS default bash + Linux bash).
set -u

story_id=""
repo_root="."
approved_file=""
remote="origin"
dry_run="no"
branch="docs/designs"

usage() { echo "Usage: publish-design.sh <story-id> [--repo-root <dir>] [--approved-file <file>] [--remote <name>] [--dry-run]" >&2; exit 2; }

while [ $# -gt 0 ]; do
  case "$1" in
    --repo-root)     repo_root="${2:-}"; [ -n "$repo_root" ] || usage; shift 2 ;;
    --approved-file) approved_file="${2:-}"; [ -n "$approved_file" ] || usage; shift 2 ;;
    --remote)        remote="${2:-}"; [ -n "$remote" ] || usage; shift 2 ;;
    --dry-run)       dry_run="yes"; shift ;;
    -h|--help)       usage ;;
    -*)              echo "Unknown option: $1" >&2; usage ;;
    *)
      if [ -z "$story_id" ]; then story_id="$1"; shift; else echo "Unexpected argument: $1" >&2; usage; fi ;;
  esac
done

[ -n "$story_id" ] || usage
case "$story_id" in *[!0-9]*) echo "Story id must be digits only (got: $story_id)" >&2; exit 2 ;; esac
[ -n "$approved_file" ] || approved_file="$repo_root/.linqx/design/$story_id/approved.md"

script_dir="$(cd "$(dirname "$0")" && pwd)"
wt=""
wt_parent=""
cleanup() {
  if [ -n "$wt" ]; then
    git -C "$repo_root" worktree remove --force "$wt" >/dev/null 2>&1 || rm -rf "$wt"
    git -C "$repo_root" worktree prune >/dev/null 2>&1 || true
    [ -n "$wt_parent" ] && rmdir "$wt_parent" >/dev/null 2>&1
    wt=""
  fi
}
trap cleanup EXIT

fail() { # fail <reason>
  echo "PUBLISH: failed: $1"
  echo "KEPT: $approved_file (local approved design is unchanged)"
  echo "RESULT: FAILED"
  exit 1
}

ado_step() {
  echo "ADO_ATTACH: ask the developer before writing to ADO. If they agree and ADO MCP or REST tools are available, upload $approved_file as an attachment and link it to work item $story_id as an AttachedFile. If the tools are unavailable, tell the developer to attach $approved_file to work item $story_id manually in Azure DevOps."
}

git -C "$repo_root" rev-parse --git-dir >/dev/null 2>&1 || fail "$repo_root is not a git repository"
[ -f "$approved_file" ] || fail "approved design not found: $approved_file"

# Only an approved, Judge-passed design may be published.
if ! bash "$script_dir/check-design.sh" --approved "$approved_file" >/dev/null 2>&1; then
  fail "$approved_file does not pass check-design.sh --approved (Status must be Approved and Judge verdict PASS)"
fi
id_rows="$(grep -E '^\|[[:space:]]*(Story|Title)[[:space:]]*\|' "$approved_file" || true)"
case "$id_rows" in *"$story_id"*) ;; *) fail "$approved_file does not name story $story_id in its Story/Title row" ;; esac

version="$(grep -E '^\|[[:space:]]*Status[[:space:]]*\|' "$approved_file" | head -n 1 | grep -oE 'v[0-9]+\.[0-9]+' | head -n 1 || true)"
[ -n "$version" ] || fail "cannot read the design version (vX.Y) from the Status row of $approved_file"

before_head="$(git -C "$repo_root" rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
before_status="$(git -C "$repo_root" status --porcelain 2>/dev/null || true)"

# The docs/designs branch must already exist on the remote. Never create it.
GIT_TERMINAL_PROMPT=0 git -C "$repo_root" ls-remote --exit-code --heads "$remote" "$branch" >/dev/null 2>&1
ls_rc=$?
if [ "$ls_rc" -eq 2 ]; then
  fail "branch $branch does not exist on $remote. Ask Rishabh Suri or Srihari Vellaturi to create the docs-only branch; it is not created automatically."
elif [ "$ls_rc" -ne 0 ]; then
  fail "cannot reach $remote to look up branch $branch (network or credentials)."
fi
GIT_TERMINAL_PROMPT=0 git -C "$repo_root" fetch -q "$remote" "+refs/heads/$branch:refs/remotes/$remote/$branch" >/dev/null 2>&1 \
  || fail "could not fetch $remote/$branch"

wt_parent="$(mktemp -d 2>/dev/null || { mkdir -p "${TMPDIR:-/tmp}/linqx-publish.$$" && echo "${TMPDIR:-/tmp}/linqx-publish.$$"; })"
wt="$wt_parent/wt"
git -C "$repo_root" worktree add -q --detach "$wt" "refs/remotes/$remote/$branch" >/dev/null 2>&1 \
  || fail "could not create a temporary worktree for $remote/$branch"

# The branch must be docs-only.
outside="$(git -C "$wt" ls-tree -r --name-only HEAD | grep -v '^docs/designs/' || true)"
[ -z "$outside" ] || fail "$remote/$branch is not docs-only (contains files outside docs/designs/); nothing published."

target_rel="docs/designs/$story_id/approved.md"
mkdir -p "$wt/docs/designs/$story_id" || fail "could not create docs/designs/$story_id in the worktree"
cp "$approved_file" "$wt/$target_rel" || fail "could not copy $approved_file"
git -C "$wt" add -- "$target_rel" || fail "could not stage $target_rel"

if git -C "$wt" diff --cached --quiet; then
  echo "PUBLISH: unchanged: $target_rel on $remote/$branch is already identical"
  echo "RESULT: UNCHANGED"
  ado_step
  exit 0
fi

msg="docs(design): publish approved design for $story_id $version"

if [ "$dry_run" = "yes" ]; then
  echo "DRY_RUN: would commit to $branch: $msg"
  git -C "$wt" diff --cached --stat | sed 's/^/DRY_RUN: /'
  echo "DRY_RUN: would push HEAD:refs/heads/$branch to $remote (no force)"
  echo "RESULT: DRY_RUN"
  ado_step
  exit 0
fi

git -C "$wt" commit -q -m "$msg" -- "$target_rel" >/dev/null 2>&1 || fail "could not commit in the temporary worktree (is git user.name/user.email set?)"

push_out=""
pushed="no"
attempt=1
while [ "$attempt" -le 3 ]; do
  push_out="$(GIT_TERMINAL_PROMPT=0 git -C "$wt" push "$remote" "HEAD:refs/heads/$branch" 2>&1)" && { pushed="yes"; break; }
  case "$push_out" in
    *TF401027*|*TF401289*|*denied*|*Denied*|*permission*|*Permission*|*not\ authorized*|*403*|*Authentication\ failed*|*could\ not\ read\ Username*)
      break ;;  # permission problem: retrying won't help
  esac
  # Otherwise assume the remote moved (another publish landed first): rebase and retry, never force.
  GIT_TERMINAL_PROMPT=0 git -C "$repo_root" fetch -q "$remote" "+refs/heads/$branch:refs/remotes/$remote/$branch" >/dev/null 2>&1 || break
  if ! git -C "$wt" rebase -q "$remote/$branch" >/dev/null 2>&1; then
    git -C "$wt" rebase --abort >/dev/null 2>&1 || true
    push_out="$push_out
conflict: $target_rel changed on $remote/$branch at the same time"
    break
  fi
  attempt=$((attempt + 1))
done

if [ "$pushed" != "yes" ]; then
  printf '%s\n' "$push_out" | sed 's/^/  git: /'
  case "$push_out" in
    *TF401027*|*TF401289*|*denied*|*Denied*|*permission*|*Permission*|*not\ authorized*|*403*|*Authentication\ failed*|*could\ not\ read\ Username*)
      fail "push to $branch was rejected (no permission). Only Rishabh Suri and Srihari Vellaturi can push to $branch; ask one of them to publish $approved_file." ;;
    *)
      fail "push to $branch did not succeed; nothing was force-pushed. Retry later." ;;
  esac
fi

commit_sha="$(git -C "$wt" rev-parse HEAD)"
cleanup

after_head="$(git -C "$repo_root" rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
after_status="$(git -C "$repo_root" status --porcelain 2>/dev/null || true)"
if [ "$before_head" != "$after_head" ] || [ "$before_status" != "$after_status" ]; then
  echo "NOTE: the working tree or branch changed during publish; check git status."
fi

echo "PUBLISH: published $target_rel to $remote/$branch"
echo "COMMIT: $commit_sha $msg"
echo "RESULT: PUBLISHED"
ado_step
exit 0
