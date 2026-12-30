import { withPreamble } from './guardrails.mjs';

export function stagePromptS1({ runId, storyId }) {
  return withPreamble(`Stage S1 (brainstorm + adapter) for runId ${runId}, story ${storyId}.
Read e2e/.runs/${runId}/story.json. Never call ADO.
Invoke Superpowers brainstorming under the non-interactive contract:
- zero clarifying questions; list open points as assumptions
- do not offer the visual companion; skip design-approval and spec-review gates
- write only e2e/.runs/${runId}/brainstorm.md; do not write docs/superpowers/; do not git commit
- do not invoke writing-plans
Then write e2e/.runs/${runId}/planner-input.md with the six required headings.
Copy slug and paths from story.json. Stop when planner-input.md is written. Do not run the Planner.`);
}

export function stagePromptS2({ runId, storyId, slug, plannerInput, validationErrors }) {
  const retry = validationErrors ? `\nPrevious validation errors:\n${validationErrors}\n` : '';
  return withPreamble(`Stage S2 (Planner) for runId ${runId}, story ${storyId}, slug ${slug}.
Invoke playwright-test-planner with the planner-input.md contents inline below.
Cover every [UAT-n]. Put ### Test data, ### Test users, ### Orgs, **Org:**, and a Brainstorm coverage note in the overview. Default org is PlaywrightAutomation.
Write e2e/specs/${storyId}-${slug}.md. No YAML frontmatter.
**File:** e2e/tests/${storyId}-${slug}/<scenario>.spec.ts
**Seed:** e2e/tests/seed*.spec.ts
Stop when the plan is saved. Do not review or generate tests.
${retry}
----- planner-input.md -----
${plannerInput}
----- end planner-input.md -----`);
}

export function stagePromptS3({ runId, storyId, slug }) {
  return withPreamble(`Stage S3 (Generator) for runId ${runId}, story ${storyId}.
The harness already ran approval.mjs check. Do not run approval.mjs check and do not treat its absence as a failure.
Invoke playwright-test-generator for e2e/specs/${storyId}-${slug}.md.
Write specs under e2e/tests/${storyId}-${slug}/ with // [UAT-n] on tagged assertions.
Tags: @story-${storyId}, @uat-<n>, one of @readonly or @mutating, optional @smoke.
Do not run tests.`);
}

export function stagePromptS4({ runId, specPath }) {
  return withPreamble(`Stage S4 (Healer) for runId ${runId}.
Invoke playwright-test-healer for one failing spec: ${specPath}.
One heal attempt only. Never call healer-guard.mjs. Never call approval.mjs approve.
Locator fixes are allowed; do not change [UAT-n] matchers or expected values.`);
}
