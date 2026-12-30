#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
# pr-preflight.sh: chat-ai requires --target-branch and PRs back into it (no release_* flow).
mk_pf_repo chat-ai
run_pf chat-ai
assert_eq "chat-ai without --target-branch: exit 2" 2 "$RC"
assert_contains "asks for --target-branch" "$ERR" "--target-branch"
run_pf chat-ai --target-branch xena-qa
assert_eq "chat-ai with --target-branch: exit 0" 0 "$RC"
assert_contains "target is the base branch" "$OUT" '"target": "xena-qa"'
assert_not_contains "no release_* target" "$OUT" '"target": "release_'
finish
