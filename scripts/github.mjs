// Reads the owner's public repos from GitHub with one GraphQL query (paged), or from the committed snapshot.
import { readFile, writeFile } from 'node:fs/promises';

export const GITHUB_LOGIN = 'kharoldcanova';

const QUERY = `query ($login: String!, $cursor: String) {
  user(login: $login) {
    repositories(first: 100, after: $cursor, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: NAME, direction: ASC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name description url homepageUrl isFork isArchived pushedAt stargazerCount
        languages(first: 5, orderBy: { field: SIZE, direction: DESC }) { nodes { name } }
        repositoryTopics(first: 20) { nodes { topic { name } } }
      }
    }
  }
}`;

/**
 * @typedef {object} Repo
 * @property {string} name
 * @property {string} description empty when the repo has none
 * @property {string} url
 * @property {string} homepage empty when the repo has none
 * @property {boolean} isFork
 * @property {boolean} isArchived
 * @property {string} pushedAt ISO date
 * @property {number} stars
 * @property {string[]} languages by size, largest first
 * @property {string[]} topics
 */

/**
 * @typedef {object} RepoNode
 * @property {string} name
 * @property {string | null} description
 * @property {string} url
 * @property {string | null} homepageUrl
 * @property {boolean} isFork
 * @property {boolean} isArchived
 * @property {string} pushedAt
 * @property {number} stargazerCount
 * @property {{ nodes: Array<{ name: string }> }} languages
 * @property {{ nodes: Array<{ topic: { name: string } }> }} repositoryTopics
 */

/** @param {RepoNode} node @returns {Repo} */
export function normalizeRepo(node) {
  return {
    name: node.name,
    description: node.description?.trim() ?? '',
    url: node.url,
    homepage: node.homepageUrl?.trim() ?? '',
    isFork: node.isFork,
    isArchived: node.isArchived,
    pushedAt: node.pushedAt,
    stars: node.stargazerCount,
    languages: node.languages.nodes.map((l) => l.name),
    topics: node.repositoryTopics.nodes.map((t) => t.topic.name),
  };
}

/**
 * @param {{ token: string, login?: string, fetchImpl?: typeof fetch }} options
 * @returns {Promise<Repo[]>} sorted by name
 */
export async function fetchRepos({ token, login = GITHUB_LOGIN, fetchImpl = fetch }) {
  /** @type {Repo[]} */
  const repos = [];
  /** @type {string | null} */
  let cursor = null;
  do {
    const response = await fetchImpl('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        authorization: `bearer ${token}`,
        'content-type': 'application/json',
        'user-agent': 'portfolio-content-script',
      },
      body: JSON.stringify({ query: QUERY, variables: { login, cursor } }),
    });
    if (!response.ok) throw new Error(`GitHub API answered ${response.status}`);
    /** @type {{ data?: { user?: { repositories?: { pageInfo: { hasNextPage: boolean, endCursor: string | null }, nodes: RepoNode[] } } }, errors?: Array<{ message: string }> }} */
    const body = await response.json();
    if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join('; '));
    const page = body.data?.user?.repositories;
    if (!page) throw new Error('unexpected GitHub API response');
    repos.push(...page.nodes.map(normalizeRepo));
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);
  return repos.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Fetches the repos when there is a token and refreshes the snapshot; otherwise, or on any network error,
 * reads the snapshot. Never throws for network problems.
 * @param {{ token?: string, snapshotPath: URL, fetchImpl?: typeof fetch, log: Pick<Console, 'warn' | 'info'> }} options
 * @returns {Promise<{ repos: Repo[] | null, source: 'github' | 'snapshot' | 'none' }>}
 */
export async function loadRepos({ token, snapshotPath, fetchImpl, log }) {
  if (token) {
    try {
      const repos = await fetchRepos({ token, fetchImpl });
      await writeFile(snapshotPath, `${JSON.stringify(repos, null, 2)}\n`);
      return { repos, source: 'github' };
    } catch (error) {
      log.warn(`[content] warning: GitHub unreachable (${/** @type {Error} */ (error).message}); using the snapshot`);
    }
  } else {
    log.warn('[content] warning: GITHUB_TOKEN is not set; using the snapshot src/data/github-repos.json');
  }
  try {
    const repos = /** @type {Repo[]} */ (JSON.parse(await readFile(snapshotPath, 'utf8')));
    return { repos, source: 'snapshot' };
  } catch {
    log.warn('[content] warning: no snapshot at src/data/github-repos.json; GitHub projects are left out');
    return { repos: null, source: 'none' };
  }
}
