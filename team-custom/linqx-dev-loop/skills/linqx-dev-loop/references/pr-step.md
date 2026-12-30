# Promotion and PR step (P5): parent only, after validation PASS and Judge YES, the post-loop Code Review is CLEAN, and the remaining post-loop gates are done

Never let the Builder, Judge or Diagnoser push, merge, or open a PR. **Promotion, conflict resolution and PR rules come from linqx-branching-strategy** (sections 2–6, section 7, its chat-ai note and its Playwright E2E section); load it and follow it. This file only adds the loop's own preflight, drafting and tracking.

## When to pause

Pause with `W1 WAIT`, role `branching`, only when linqx-branching-strategy itself asks the developer a question or tells the agent to stop and ask, and save it in `release-proposal.md`. After the answer, continue P5 as linqx-branching-strategy directs. An `end` answer stops the loop (`STOP ended-by-human`).

## Steps

1. **Determine the PR.** Follow linqx-branching-strategy to get the source branch, target branch and comparison base, and do the checks it requires before pushing.
2. **Preflight and draft.** Run `bash <LINQX_DEV_LOOP_ROOT>/skills/linqx-dev-loop/scripts/pr-preflight.sh` with `--work-item <id> --repo <frac-pro-ops|chat-ai> --source <source> --target-branch <target> --base <comparison base sha> --loop-dir <LOOP_DIR>` (no `--push`), passing the values from linqx-branching-strategy. It verifies the pass reports and prints the source, target, commits, files and compare URL. Draft `pr-draft.md` from `request.md`, the Judge report and preflight output: title and description per linqx-branching-strategy 6.2–6.3, one line per AC with evidence, and source and target.
3. **Push and raise the PR.** Do every approval and review step linqx-branching-strategy requires before pushing, then re-run preflight with `--push` (it pushes only the given source branch, never forced). Raise the PR as linqx-branching-strategy directs. Append `STATE: PASSED | pass: N | pr: <url>` immediately. If no ADO MCP is available, report the ready-to-paste PR and compare URL and append `pr: pending manual creation`. End here.

## Resume

If the last `STATE:` line is `PAUSED` with `waiting_on: branching`, re-post the question saved in `release-proposal.md` and continue P5 after the answer. Loops paused by an older version, including on its old promotion or PR confirmation roles, restart P5 under the current linqx-branching-strategy: discard any earlier `pr-draft.md` and run preflight again.
