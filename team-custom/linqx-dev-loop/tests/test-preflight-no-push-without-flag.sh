#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
# pr-preflight.sh: nothing is pushed without --push; with --push only the feature source is pushed (never forced).
mk_pf_repo frac-pro-ops
BARE="$(mk_tmp)/origin.git"; git init -q --bare "$BARE"; git remote add origin "$BARE"
run_pf frac-pro-ops --target-branch release_qa
assert_eq "no --push: exit 0" 0 "$RC"
assert_eq "origin has no branches" "" "$(git ls-remote --heads "$BARE")"
run_pf frac-pro-ops --target-branch release_qa --push
assert_eq "--push: exit 0" 0 "$RC"
assert_contains "pushed: true" "$OUT" '"pushed": true'
assert_eq "only the feature branch is on origin" "refs/heads/$PF_WORK" "$(git ls-remote --heads "$BARE" | cut -f2)"
assert_file_lacks "the script never uses --force" "$PREFLIGHT" "--force"
finish
