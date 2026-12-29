import { deriveSlug } from './slug.mjs';
import { storyPaths } from './run-state.mjs';
import { sha256Text } from './plan-hash.mjs';

const DEFAULT_ORG = 'Stratagen';
const DEFAULT_PROJECT = 'FracPro-OPS';

export function parseUatsFromStory(fields = {}) {
  const blobs = [
    fields['Microsoft.VSTS.Common.AcceptanceCriteria'],
    fields['System.Description'],
    fields.acceptanceCriteria,
    fields.description,
  ]
    .filter(Boolean)
    .map((value) => String(value).replace(/<[^>]+>/g, ' '));
  const text = blobs.join('\n');
  const found = [];
  const re = /\[?UAT[-\s]?(\d+)\]?[:.\s-]*([^\n\[]+)/gi;
  let match;
  while ((match = re.exec(text))) {
    found.push({ n: Number(match[1]), text: match[2].trim() });
  }
  if (found.length === 0 && text.trim()) {
    const lines = text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    lines.forEach((line, index) => found.push({ n: index + 1, text: line }));
  }
  const unique = [];
  const seen = new Set();
  for (const item of found) {
    if (seen.has(item.n)) continue;
    seen.add(item.n);
    unique.push(item);
  }
  return unique.sort((a, b) => a.n - b.n);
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
    orgName: 'PlaywrightAutomation',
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
  org = DEFAULT_ORG,
  project = DEFAULT_PROJECT,
  fetchImpl = fetch,
}) {
  if (!pat) throw new Error('ADO_READONLY_PAT is required');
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
  org = DEFAULT_ORG,
  project = DEFAULT_PROJECT,
  repo = 'frac-pro-ops',
  fetchImpl = fetch,
}) {
  if (!pat) throw new Error('E2E_RUNNER_GIT_PAT is required to create a PR');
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
