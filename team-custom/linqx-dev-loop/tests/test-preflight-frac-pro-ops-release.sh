#!/usr/bin/env bash
set -u
. "$(dirname "$0")/lib.sh"
# pr-preflight.sh: uses the source and target given by the caller from linqx-branching-strategy.
mk_pf_repo frac-pro-ops
for e in qa uat preprod; do
  run_pf frac-pro-ops --target-branch "release_$e"
  assert_eq "--target-branch release_$e: exit 0" 0 "$RC"
  assert_contains "source is the feature branch for $e" "$OUT" "\"source\": \"$PF_WORK\""
  assert_contains "target is release_$e" "$OUT" "\"target\": \"release_$e\""
done
run_pf frac-pro-ops --target-branch playwright_exploration
assert_eq "generic target for the E2E exception: exit 0" 0 "$RC"
assert_contains "generic target is returned unchanged" "$OUT" '"target": "playwright_exploration"'
run_pf frac-pro-ops
assert_contains "no target: defer to linqx-branching-strategy" "$OUT" "no target branch given"
assert_contains "no target: null" "$OUT" '"target": null'
run_pf frac-pro-ops --push
assert_eq "push without a target is refused" 2 "$RC"
run_pf frac-pro-ops --target-branch 'bad..target'
assert_eq "bad --target-branch: exit 2" 2 "$RC"
run_pf frac-pro-ops --target-branch "$PF_WORK"
assert_eq "same source and target: exit 2" 2 "$RC"
run_pf frac-pro-ops --target-env qa
assert_eq "old --target-env option is gone" 2 "$RC"

BARE="$(mk_tmp)/origin.git"; git init -q --bare "$BARE"; git remote add origin "$BARE"
for b in release_qa release_uat release_preprod unified_qa unified_uat unified_preprod unified_production; do
  run_pf frac-pro-ops --source "$b" --target-branch release_dev
  assert_eq "$b cannot be the PR source" 2 "$RC"
  assert_contains "$b is refused" "$ERR" "refusing source branch"
  run_pf frac-pro-ops --source "$b" --target-branch release_dev --push
  assert_eq "$b cannot be pushed" 2 "$RC"
done
run_pf frac-pro-ops --source "$PF_WORK:refs/heads/release_qa" --target-branch release_qa --push
assert_eq "a refspec cannot push to another branch" 2 "$RC"
run_pf chat-ai --source release_qa --target-branch xena-qa --push
assert_eq "shared branches are refused for chat-ai too" 2 "$RC"
assert_eq "refused pushes send nothing" "" "$(git ls-remote --heads "$BARE")"
finish
