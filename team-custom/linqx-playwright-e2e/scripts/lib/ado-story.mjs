import { deriveSlug } from './slug.mjs';
import { storyPaths } from './run-state.mjs';
import { sha256Text } from './plan-hash.mjs';
import { extractOrgsFromStory, resolveStoryOrg } from './org-plan.mjs';

const DEFAULT_ADO_ORG = 'Stratagen';
const DEFAULT_PROJECT = 'FracPro-OPS';

function storyText(fields = {}) {
  return [
    fields['Microsoft.VSTS.Common.AcceptanceCriteria'],
    fields['System.Description'],
    fields.acceptanceCriteria,
    fields.description,
  ]
    .filter(Boolean)
    .map((value) => String(value).replace(/<[^>]+>/g, ' '))
    .join('\n');
}

function uniqueSorted(items) {
  const unique = [];
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.n)) continue;
    seen.add(item.n);
    unique.push(item);
  }
  return unique.sort((a, b) => a.n - b.n);
}

function parseTaggedUats(text) {
  const found = [];
  const re = /\[UAT[-\s]?(\d+)\][:.\s-]*([^\n\[]+)/gi;
  let match;
  while ((match = re.exec(text))) {
    found.push({ n: Number(match[1]), text: match[2].trim() });
  }
  return uniqueSorted(found);
}

function parseNumberedCriteria(text) {
  const lines = String(text ?? '').split(/\n/);
  const found = [];
  let current = null;
  const heading = /^(?:#{1,6}\s*)?(\d+)[.)]\s+(.+)$/;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(heading);
    if (match) {
      if (current) found.push(current);
      current = { n: Number(match[1]), text: match[2].trim() };
      continue;
    }
    if (current) current.text = `${current.text} ${line}`.trim();
  }
  if (current) found.push(current);
  return uniqueSorted(found);
}

export function parseUatsFromStory(fields = {}) {
  const text = storyText(fields);
  const tagged = parseTaggedUats(text);
  const numbered = parseNumberedCriteria(text);
  if (numbered.length > tagged.length) return numbered;
  if (tagged.length > 0) return tagged;
  if (numbered.length > 0) return numbered;
  if (!text.trim()) return [];
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => ({ n: index + 1, text: line }));
}

export function buildStoryJson({ id, title, uats, designDoc, baseUrl, runId }) {
  if (!uats?.length) {
    throw new Error('story has no UAT criteria');
  }
  const slug = deriveSlug(title);
  const paths = storyPaths(id, slug);
  const story = {
    id: String(id),
    storyId: String(id),
    title,
    slug,
    uats,
    designDoc: designDoc ?? null,
    baseUrl: baseUrl ?? 'https://ops-qa.fracpro.ai',
    orgName: resolveStoryOrg(`${title}\n${(uats ?? []).map((item) => item.text ?? item).join('\n')}`),
    orgs: extractOrgsFromStory(`${title}\n${(uats ?? []).map((item) => item.text ?? item).join('\n')}`),
    runId,
    paths: {
      ...paths,
      brainstorm: `e2e/.runs/${runId}/brainstorm.md`,
      plannerInput: `e2e/.runs/${runId}/planner-input.md`,
    },
  };
  story.storySha256 = sha256Text(JSON.stringify({ id: story.id, title: story.title, uats: story.uats, slug }));
  return story;
}

export async function fetchAdoStory({
  storyId,
  pat,
  org = DEFAULT_ADO_ORG,
  project = DEFAULT_PROJECT,
  fetchImpl = fetch,
}) {
  if (!pat) throw new Error('ADO_FULL_ACCESS_PAT is required (ADO_READONLY_PAT may override)');
  const url = `https://dev.azure.com/${org}/${project}/_apis/wit/workitems/${storyId}?$expand=all&api-version=7.1`;
  const auth = Buffer.from(`:${pat}`, 'utf8').toString('base64');
  const response = await fetchImpl(url, {
    headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`ADO story fetch failed with HTTP ${response.status}`);
  }
  const body = await response.json();
  const fields = body.fields ?? {};
  return {
    id: String(body.id ?? storyId),
    title: fields['System.Title'] ?? '',
    fields,
    uats: parseUatsFromStory(fields),
  };
}

export async function createAdoPullRequest({
  pat,
  sourceBranch,
  targetBranch = 'playwright_exploration',
  title,
  description,
  org = DEFAULT_ADO_ORG,
  project = DEFAULT_PROJECT,
  repo = 'frac-pro-ops',
  fetchImpl = fetch,
}) {
  if (!pat) throw new Error('ADO_GIT is required to create a PR');
  if (targetBranch !== 'playwright_exploration') {
    throw new Error('PR target must be playwright_exploration');
  }
  const url = `https://dev.azure.com/${org}/${project}/_apis/git/repositories/${repo}/pullrequests?api-version=7.1`;
  const auth = Buffer.from(`:${pat}`, 'utf8').toString('base64');
  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sourceRefName: `refs/heads/${sourceBranch}`,
      targetRefName: `refs/heads/${targetBranch}`,
      title,
      description,
    }),
  });
  if (!response.ok) {
    throw new Error(`ADO PR creation failed with HTTP ${response.status}`);
  }
  return response.json();
}
