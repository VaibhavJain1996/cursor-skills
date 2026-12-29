export const REQUIRED_HEADINGS = [
  '# Story Context',
  '## Acceptance Criteria',
  '## Brainstormed Scenarios & Edge Cases',
  '## Additional Suggested Scenarios (no UAT mapping)',
  '## Per-Flow Test Data Notes',
  '## Required Output Paths',
];

export const OPTIONAL_HEADINGS = ['## Reviewer Change Requests'];

export function validatePlannerInput(markdown, uats) {
  const errors = [];
  const text = String(markdown ?? '');
  for (const heading of REQUIRED_HEADINGS) {
    const re = new RegExp(`^${escapeRegExp(heading)}\\s*$`, 'm');
    if (!re.test(text)) errors.push(`missing heading: ${heading}`);
  }
  const wanted = (uats ?? []).map((item) => String(item).trim()).filter(Boolean);
  for (const uat of wanted) {
    const token = uat.startsWith('[') ? uat : `[${uat}]`;
    if (!text.includes(token) && !text.includes(uat)) {
      errors.push(`missing story criterion ${token}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
