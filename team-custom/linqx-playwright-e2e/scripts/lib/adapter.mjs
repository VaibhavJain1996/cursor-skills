import { REQUIRED_HEADINGS } from './validate-input.mjs';
import { DEFAULT_ORG } from './org-slug.mjs';
import { extractOrgsFromStory, switchOrder } from './org-plan.mjs';

function headingPresent(markdown, heading) {
  return new RegExp(`^${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm').test(markdown);
}

function extractSection(markdown, heading) {
  const text = String(markdown ?? '');
  const start = text.search(new RegExp(`^${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm'));
  if (start < 0) return '';
  const after = text.slice(start).split('\n').slice(1).join('\n');
  const next = after.search(/^#{1,2} /m);
  return (next < 0 ? after : after.slice(0, next)).trim();
}

function formatUats(uats) {
  return (uats ?? [])
    .map((item, index) => {
      if (typeof item === 'string') {
        const token = item.includes('[UAT-') ? item : `[UAT-${index + 1}] ${item}`;
        return token;
      }
      const n = item.n ?? index + 1;
      return `[UAT-${n}] ${item.text ?? item.criterion ?? ''}`.trim();
    })
    .join('\n');
}

/**
 * Structured adapter: brainstorm.md + story metadata -> planner-input.md with six required headings.
 * On the runner, slug and paths come from story.json and are copied verbatim.
 */
export function buildPlannerInput({ story, brainstormMd, reviewerChangeRequests } = {}) {
  const source = String(brainstormMd ?? '');
  const alreadyStructured = REQUIRED_HEADINGS.every((heading) => headingPresent(source, heading));
  const id = String(story?.id ?? story?.storyId ?? '');
  const title = String(story?.title ?? '');
  const slug = String(story?.slug ?? '');
  const baseUrl = story?.baseUrl ?? story?.targetEnv ?? 'https://ops-qa.fracpro.ai';
  const design = story?.designDoc ?? story?.designDocPath ?? '(none)';
  const uats = story?.uats ?? story?.acceptanceCriteria ?? [];
  const storyOrg = story?.orgName ?? DEFAULT_ORG;
  const storyOrgs = story?.orgs?.length ? story.orgs : extractOrgsFromStory(`${title}\n${formatUats(uats)}`);
  const paths = story?.paths ?? {};
  const seed = paths.seed ?? 'e2e/tests/seed*.spec.ts';
  const plan = paths.plan ?? (id && slug ? `e2e/specs/${id}-${slug}.md` : 'e2e/specs/<id>-<slug>.md');
  const testsDir = paths.testsDir ?? (id && slug ? `e2e/tests/${id}-${slug}` : 'e2e/tests/<id>-<slug>');

  let body;
  if (alreadyStructured) {
    body = source.trim();
  } else {
    const scenarios = extractSection(source, '## Brainstormed Scenarios & Edge Cases') || source.trim() || 'See brainstorm.md.';
    const extra = extractSection(source, '## Additional Suggested Scenarios (no UAT mapping)') || 'None recorded.';
    const dataNotes =
      extractSection(source, '## Per-Flow Test Data Notes') ||
      'Per-flow decision: read-only where no writes occur; mutating flows create records inside PlaywrightAutomation as the plan specifies.';
    body = [
      '# Story Context',
      `ADO ID: ${id}`,
      `Title: ${title}`,
      `Target env: ${baseUrl}`,
      `Org: ${storyOrg}`,
      `Orgs needed: ${storyOrgs.join(', ')}`,
      `Switch order: ${switchOrder(storyOrgs).join(' -> ')}`,
      `Design doc: ${design}`,
      '',
      '## Acceptance Criteria',
      formatUats(uats) || '(none)',
      '',
      '## Brainstormed Scenarios & Edge Cases',
      scenarios,
      '',
      '## Additional Suggested Scenarios (no UAT mapping)',
      extra,
      '',
      '## Per-Flow Test Data Notes',
      dataNotes,
      '',
      '## Required Output Paths',
      `**Seed:** ${seed}`,
      `Plan: ${plan}`,
      `**File:** ${testsDir}/<scenario>.spec.ts`,
    ].join('\n');
  }

  if (reviewerChangeRequests) {
    if (!headingPresent(body, '## Reviewer Change Requests')) {
      body = `${body.trim()}\n\n## Reviewer Change Requests\n${reviewerChangeRequests.trim()}\n`;
    } else {
      body = `${body.trim()}\n${reviewerChangeRequests.trim()}\n`;
    }
  }
  return `${body.trim()}\n`;
}

export function appendReviewerChangeRequest(plannerInput, { sender, notes, at = new Date().toISOString() }) {
  const block = `- ${at} ${sender}: ${String(notes ?? '').trim()}`;
  const text = String(plannerInput ?? '').trim();
  if (headingPresent(text, '## Reviewer Change Requests')) {
    return `${text}\n${block}\n`;
  }
  return `${text}\n\n## Reviewer Change Requests\n${block}\n`;
}
