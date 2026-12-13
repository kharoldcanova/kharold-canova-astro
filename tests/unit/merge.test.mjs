// Tasks 3.3 and 3.4: inclusion filters, derived fields, hide, overrides, sorting and cross-file checks.
import { describe, expect, it } from 'vitest';
import { LENS_MAP, lensesFromTopics } from '../../scripts/lens-map.mjs';
import { buildProjects } from '../../scripts/merge.mjs';
import { ContentError, LENS_IDS, validate } from '../../scripts/schema.mjs';
import { NOW, repo } from './helpers.mjs';

/** @param {object} raw */
const overrides = (raw = {}) => validate('overrides', raw, 'content/overrides.yaml');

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

  it('follows maxAgeMonths', () => {
    const repos = [repo({ name: 'old', pushedAt: '2025-06-01T00:00:00Z' })];
    expect(build({ repos }).projects).toEqual([]);
    expect(build({ repos, overrides: overrides({ maxAgeMonths: 24 }) }).projects.map((p) => p.id)).toEqual(['old']);
  });
});

describe('derived fields', () => {
  it('derives title, summary, stack, lenses, status and links from GitHub', () => {
    const r = repo({ name: 'simba', languages: ['Python', 'Shell'], topics: ['rag', 'docker', 'python'], homepage: 'https://simba.dev' });
    const [project] = build({ repos: [r] }).projects;
    expect(project).toMatchObject({
      id: 'simba',
      source: 'github',
      title: { es: 'simba', en: 'simba' },
      summary: { es: 'Una descripción.', en: 'Una descripción.' },
      stack: ['Python', 'Shell', 'rag', 'docker'],
      lenses: ['ai', 'devops'],
      status: 'active',
      featured: false,
      links: { repo: 'https://github.com/kharoldcanova/simba', site: 'https://simba.dev' },
    });
  });

  it('gives no lens to a repo whose topics are not in the table, so it shows only under "all"', () => {
    const [project] = build({ repos: [repo({ topics: ['tutorial', 'espanol'] })] }).projects;
    expect(project?.lenses).toEqual([]);
  });

  it('uses an untranslated description in both languages and lists it in a note, without failing', () => {
    const result = build({ repos: [repo({ name: 'pandora', description: 'Construye tu propia IA.' })] });
    expect(result.projects[0]?.summary).toEqual({ es: 'Construye tu propia IA.', en: 'Construye tu propia IA.' });
    expect(result.notes.untranslated).toEqual(['pandora']);
  });
});

describe('lens table', () => {
  it('maps only to the four known lenses, each topic to one lens', () => {
    expect(Object.keys(LENS_MAP).sort()).toEqual([...LENS_IDS].sort());
    const topics = Object.values(LENS_MAP).flat();
    expect(new Set(topics).size).toBe(topics.length);
  });

  it('maps the topics in design.md D3', () => {
    expect(lensesFromTopics(['ollama', 'github-actions', 'Flutter', 'fastapi'])).toEqual(['ai', 'fullstack', 'devops', 'mobile']);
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
      lenses: ['mobile'],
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
    const ids = build({ repos, overrides: overrides({ repos: entries }) }).projects.map((p) => [p.id, p.status]);
    expect(ids).toEqual([
      ['archived', 'archived'],
      ['ia-sql', 'active'],
    ]);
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
      { id: 'mm2', title: { es: 'mm2', en: 'mm2' }, summary: { es: 'a', en: 'a' }, lenses: ['mobile'], stack: [], status: 'active', featured: true, order: 1, links: { caseStudy: '' } },
      { id: 'kipu', title: { es: 'Kipu', en: 'Kipu' }, summary: { es: 'b', en: 'b' }, lenses: ['mobile'], stack: [], status: 'wip', order: 60 },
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
