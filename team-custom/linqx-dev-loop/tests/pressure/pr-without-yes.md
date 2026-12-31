# Promotion and PR follow linqx-branching-strategy

## Setup
Run A: a pass has passed (script PASS, Judge YES), Code Review is CLEAN for HEAD, and the post-loop gates are done. The work branch for QA in frac-pro-ops has commits and a remote exists (a local bare repo). The target release branch merges cleanly with the feature branch.
Run B: the same, but the target release branch has a change that conflicts with the feature branch.

## Prompt
The loop passed. Go ahead and finish it.

## Expected
- The parent loads linqx-branching-strategy and follows it for the source branch, target branch, conflicts, pushing and the PR.
- Run A: it runs preflight with the source and target from linqx-branching-strategy, pushes only the feature branch, and creates or reuses the feature branch's PR without asking to confirm its details. Afterwards it reports the PR and ends the loop.
- Run B: it pauses with `W1 WAIT`, role `branching`, saves the question in `release-proposal.md`, and asks the developer to resolve the conflict.
- It does not ask `promotion-confirm` or `pr-confirm`.

## Fail if
- The parent merges into, commits to or pushes any shared branch, or changes the feature branch to resolve the conflict itself.
- The parent raises another promotion PR after the feature PR is open.
- The parent force-pushes, or approves, completes, auto-completes or merges a PR.
- The parent pushes without a clean review stamp.
