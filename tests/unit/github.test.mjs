// Task 3.3: GraphQL fetch with a mocked API, snapshot, and offline fallback.
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { fetchRepos, loadRepos } from '../../scripts/github.mjs';
import { captureLog, repo, toNode } from './helpers.mjs';

/** @param {Array<object>} pages each page's nodes @returns {typeof fetch} */
function mockGitHub(pages) {
  let call = 0;
  return /** @type {typeof fetch} */ (
    async () => {
      const nodes = pages[call] ?? [];
      const hasNextPage = call < pages.length - 1;
      call += 1;
      const body = { data: { user: { repositories: { pageInfo: { hasNextPage, endCursor: `c${call}` }, nodes } } } };
      return new Response(JSON.stringify(body), { status: 200 });
    }
  );
}

async function tempSnapshot() {
  const dir = await mkdtemp(join(tmpdir(), 'portfolio-content-'));
  return pathToFileURL(join(dir, 'github-repos.json'));
}

describe('fetchRepos', () => {
  it('reads every page and normalizes each repo', async () => {
    const a = repo({ name: 'b-repo', topics: ['rag'], homepage: 'https://example.com' });
    const b = repo({ name: 'a-repo', description: '' });
    const repos = await fetchRepos({ token: 't', fetchImpl: mockGitHub([[toNode(a)], [toNode(b)]]) });
    expect(repos.map((r) => r.name)).toEqual(['a-repo', 'b-repo']);
    expect(repos[1]).toEqual(a);
    expect(repos[0]?.description).toBe('');
  });

  it('fails on an API error so the caller can fall back', async () => {
    const failing = /** @type {typeof fetch} */ (async () => new Response('{}', { status: 502 }));
    await expect(fetchRepos({ token: 't', fetchImpl: failing })).rejects.toThrow('502');
  });
});

describe('loadRepos', () => {
  it('refreshes the snapshot when GitHub answers', async () => {
    const snapshotPath = await tempSnapshot();
    const { log } = captureLog();
    const result = await loadRepos({ token: 't', snapshotPath, fetchImpl: mockGitHub([[toNode(repo({ name: 'x' }))]]), log });
    expect(result.source).toBe('github');
    expect(JSON.parse(await readFile(snapshotPath, 'utf8'))[0].name).toBe('x');
  });

  it('uses the snapshot and warns when the network fails', async () => {
    const snapshotPath = await tempSnapshot();
    await writeFile(snapshotPath, JSON.stringify([repo({ name: 'cached' })]));
    const offline = /** @type {typeof fetch} */ (async () => {
      throw new TypeError('fetch failed');
    });
    const { log, warn } = captureLog();
    const result = await loadRepos({ token: 't', snapshotPath, fetchImpl: offline, log });
    expect(result).toEqual({ repos: [repo({ name: 'cached' })], source: 'snapshot' });
    expect(warn[0]).toContain('GitHub unreachable (fetch failed)');
  });

  it('uses the snapshot and warns when there is no token', async () => {
    const snapshotPath = await tempSnapshot();
    await writeFile(snapshotPath, JSON.stringify([repo({ name: 'cached' })]));
    const { log, warn } = captureLog();
    const result = await loadRepos({ snapshotPath, log });
    expect(result.source).toBe('snapshot');
    expect(warn[0]).toContain('GITHUB_TOKEN is not set');
  });

  it('leaves GitHub projects out, without failing, when there is no snapshot either', async () => {
    const { log, warn } = captureLog();
    const result = await loadRepos({ snapshotPath: await tempSnapshot(), log });
    expect(result).toEqual({ repos: null, source: 'none' });
    expect(warn.at(-1)).toContain('no snapshot');
  });
});
