// Shared fixtures for the content pipeline tests.
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

/** @param {string} file path from the repo root */
export function loadYaml(file) {
  return parse(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
}

/**
 * A repo as normalized by scripts/github.mjs.
 * @param {Partial<import('../../scripts/github.mjs').Repo>} fields
 * @returns {import('../../scripts/github.mjs').Repo}
 */
export function repo(fields) {
  return {
    name: 'sample',
    description: 'Una descripción.',
    url: `https://github.com/kharoldcanova/${fields.name ?? 'sample'}`,
    homepage: '',
    isFork: false,
    isArchived: false,
    pushedAt: '2026-11-01T00:00:00Z',
    stars: 0,
    languages: ['Python'],
    topics: [],
    ...fields,
  };
}

/** The same repo as the GitHub GraphQL API returns it. @param {import('../../scripts/github.mjs').Repo} r */
export function toNode(r) {
  return {
    name: r.name,
    description: r.description || null,
    url: r.url,
    homepageUrl: r.homepage || null,
    isFork: r.isFork,
    isArchived: r.isArchived,
    pushedAt: r.pushedAt,
    stargazerCount: r.stars,
    languages: { nodes: r.languages.map((name) => ({ name })) },
    repositoryTopics: { nodes: r.topics.map((name) => ({ topic: { name } })) },
  };
}

export const NOW = new Date('2026-12-13T00:00:00Z');

/**
 * @returns {{ warn: string[], info: string[], error: string[],
 *   log: { warn: (m: string) => void, info: (m: string) => void, error: (m: string) => void } }}
 */
export function captureLog() {
  /** @type {string[]} */
  const warn = [];
  /** @type {string[]} */
  const info = [];
  /** @type {string[]} */
  const error = [];
  return {
    warn,
    info,
    error,
    log: { warn: (m) => warn.push(m), info: (m) => info.push(m), error: (m) => error.push(m) },
  };
}
