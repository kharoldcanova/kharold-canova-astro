// Tasks 3.3 and 3.4: inclusion filters, derived fields, hide, overrides, sorting and cross-file checks.
import { describe, expect, it } from 'vitest';
import { ROLE_MAP, rolesFromTopics } from '../../scripts/roles-map.mjs';
import { buildProjects } from '../../scripts/merge.mjs';
import { ContentError, ROLE_IDS, validate } from '../../scripts/schema.mjs';
import { NOW, repo } from './helpers.mjs';

/**
 * Most cases test the automatic inclusion, so this helper turns it on; the "marked repos only" case
 * (the committed default) passes autoInclude: false.
 * @param {object} raw
 */
const overrides = (raw = {}) => validate('overrides', { autoInclude: true, ...raw }, 'content/overrides.yaml');

/** @param {Partial<Parameters<typeof buildProjects>[0]>} input */
function build(input) {
  return buildProjects({ repos: [], overrides: overrides(), projects: [], now: NOW, ...input });
}

/** @param {() => unknown} fn */
function errorsOf(fn) {
  try {
    fn();
  } catch (error) {
    if (error instanceof ContentError) return error.messages;
    throw error;
  }
  return [];
}

describe('inclusion filters', () => {
  it('includes a recent public repo with a description and leaves out the rest', () => {
    const repos = [
      repo({ name: 'kept' }),
      repo({ name: 'a-fork', isFork: true }),
      repo({ name: 'archived', isArchived: true }),
      repo({ name: 'no-description', description: '' }),
      repo({ name: 'old', pushedAt: '2025-12-01T00:00:00Z' }),
    ];
    expect(build({ repos }).projects.map((p) => p.id)).toEqual(['kept']);
  });

  it('with autoInclude off (the default), shows only the repos that have an entry', () => {
    const repos = [repo({ name: 'marked' }), repo({ name: 'not-marked' })];
    const off = validate('overrides', { repos: [{ repo: 'marked' }] }, 'content/overrides.yaml');
    expect(off.autoInclude).toBe(false);
    expect(build({ repos, overrides: off }).projects.map((p) => p.id)).toEqual(['marked']);
    expect(build({ repos, overrides: overrides({ repos: [{ repo: 'marked' }] }) }).projects.map((p) => p.id)).toEqual([
      'marked',
      'not-marked',
    ]);
  });

  it('follows maxAgeMonths', () => {
    const repos = [repo({ name: 'old', pushedAt: '2025-06-01T00:00:00Z' })];
    expect(build({ repos }).projects).toEqual([]);
    expect(build({ repos, overrides: overrides({ maxAgeMonths: 24 }) }).projects.map((p) => p.id)).toEqual(['old']);
  });
});

describe('derived fields', () => {
  it('derives title, summary, stack, roles and links from GitHub', () => {
    const r = repo({ name: 'simba', languages: ['Python', 'Shell'], topics: ['rag', 'docker', 'python'], homepage: 'https://simba.dev' });
    const [project] = build({ repos: [r] }).projects;
    expect(project).toMatchObject({
      id: 'simba',
      source: 'github',
      title: { es: 'simba', en: 'simba' },
      summary: { es: 'Una descripción.', en: 'Una descripción.' },
      stack: ['Python', 'Shell', 'rag', 'docker'],
      roles: ['ai', 'devops'],
      featured: false,
      links: { repo: 'https://github.com/kharoldcanova/simba', site: 'https://simba.dev' },
    });
  });

  it('gives no roles to a repo whose topics are not in the table, and it still appears', () => {
    const result = build({ repos: [repo({ topics: ['tutorial', 'espanol'] })] });
    expect(result.projects).toHaveLength(1);
    expect(result.projects[0]?.roles).toEqual([]);
  });

  it('uses an untranslated description in both languages and lists it in a note, without failing', () => {
    const result = build({ repos: [repo({ name: 'pandora', description: 'Construye tu propia IA.' })] });
    expect(result.projects[0]?.summary).toEqual({ es: 'Construye tu propia IA.', en: 'Construye tu propia IA.' });
    expect(result.notes.untranslated).toEqual(['pandora']);
  });
});

describe('roles table', () => {
  it('maps only to the four known roles, each topic to one role', () => {
    expect(Object.keys(ROLE_MAP).sort()).toEqual([...ROLE_IDS].sort());
    const topics = Object.values(ROLE_MAP).flat();
    expect(new Set(topics).size).toBe(topics.length);
  });

  it('maps the topics in design.md D3', () => {
    expect(rolesFromTopics(['ollama', 'github-actions', 'Flutter', 'fastapi'])).toEqual(['ai', 'fullstack', 'devops', 'mobile']);
  });
});

describe('curation in overrides.yaml', () => {
  it('leaves out a hidden repo', () => {
    const repos = [repo({ name: 'kipu-privacy' }), repo({ name: 'kept' })];
    expect(build({ repos, overrides: overrides({ hide: ['kipu-privacy'] }) }).projects.map((p) => p.id)).toEqual(['kept']);
  });

  it('replaces the fields an entry sets and merges links', () => {
    const repos = [repo({ name: 'lain', topics: ['flutter'], languages: ['Dart'] })];
    const entry = {
      repo: 'lain',
      featured: true,
      big: '~3 GB',
      bigLabel: { es: 'de RAM', en: 'of RAM' },
      summary: { es: 'Asistente offline.', en: 'Offline assistant.' },
      links: { demo: 'https://example.com/demo.mp4', site: '' },
    };
    const result = build({ repos, overrides: overrides({ repos: [entry] }) });
    expect(result.projects[0]).toMatchObject({
      featured: true,
      big: '~3 GB',
      bigLabel: { es: 'de RAM', en: 'of RAM' },
      summary: { es: 'Asistente offline.', en: 'Offline assistant.' },
      stack: ['Dart', 'flutter'],
      roles: ['mobile'],
      links: { repo: 'https://github.com/kharoldcanova/lain', demo: 'https://example.com/demo.mp4' },
    });
    expect(result.notes.untranslated).toEqual([]);
  });

  it('brings in a repo older than maxAgeMonths, or without description, when it has an entry', () => {
    const repos = [
      repo({ name: 'ia-sql', description: '', pushedAt: '2024-08-13T00:00:00Z' }),
      repo({ name: 'archived', isArchived: true }),
    ];
    const entries = [
      { repo: 'ia-sql', summary: { es: 'NL a SQL.', en: 'NL to SQL.' } },
      { repo: 'archived', order: 5 },
    ];
    const ids = build({ repos, overrides: overrides({ repos: entries }) }).projects.map((p) => p.id);
    expect(ids).toEqual(['archived', 'ia-sql']);
  });

  it('fails when an entry brings in a repo without description and sets no summary', () => {
    const repos = [repo({ name: 'alma', description: '' })];
    expect(errorsOf(() => build({ repos, overrides: overrides({ repos: [{ repo: 'alma' }] }) }))).toEqual([
      'content/overrides.yaml: repos[alma]: the repo has no GitHub description, so the entry must set summary',
    ]);
  });

  it('fails naming a repo in hide or repos that is not a public repo of the owner', () => {
    const raw = { hide: ['typo-repo'], repos: [{ repo: 'missing' }] };
    expect(errorsOf(() => build({ repos: [repo({ name: 'lain' })], overrides: overrides(raw) }))).toEqual([
      'content/overrides.yaml: hide: "typo-repo" is not a public repo of kharoldcanova',
      'content/overrides.yaml: repos[missing]: "missing" is not a public repo of kharoldcanova',
    ]);
  });

  it('skips the name check, with a note, when there is no repo data at all', () => {
    const result = build({ repos: null, overrides: overrides({ hide: ['anything'] }) });
    expect(result.notes.unchecked).toBe(true);
  });
});

describe('merge with projects.yaml', () => {
  const local = validate(
    'projects',
    [
      { id: 'mm2', title: { es: 'mm2', en: 'mm2' }, summary: { es: 'a', en: 'a' }, roles: ['mobile'], featured: true, order: 1, links: { caseStudy: '' } },
      { id: 'kipu', title: { es: 'Kipu', en: 'Kipu' }, summary: { es: 'b', en: 'b' }, roles: ['mobile'], order: 60 },
    ],
    'content/projects.yaml',
  );

  it('sorts featured first, then by order, then by last push', () => {
    const repos = [
      repo({ name: 'older', pushedAt: '2026-08-01T00:00:00Z' }),
      repo({ name: 'newer', pushedAt: '2026-12-01T00:00:00Z' }),
      repo({ name: 'lain' }),
    ];
    const result = build({ repos, projects: local, overrides: overrides({ repos: [{ repo: 'lain', featured: true, order: 2 }] }) });
    expect(result.projects.map((p) => p.id)).toEqual(['mm2', 'lain', 'kipu', 'newer', 'older']);
    expect(result.projects[0]?.links).toEqual({});
  });

  it('fails when a projects.yaml id equals an included repo', () => {
    expect(errorsOf(() => build({ repos: [repo({ name: 'kipu' })], projects: local }))).toEqual([
      'content/projects.yaml: [kipu]: the id equals the included repo "kipu"; curate it in content/overrides.yaml instead',
    ]);
  });
});
