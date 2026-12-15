// Task 3.1: one schema for profile.yaml, projects.yaml and overrides.yaml.
import { describe, expect, it } from 'vitest';
import { ContentError, validate } from '../../scripts/schema.mjs';
import { loadYaml } from './helpers.mjs';

/**
 * Two local projects, like entries of content/projects.yaml (the committed file may be empty).
 * Loosely typed, like loaded YAML: the tests break them on purpose.
 * @returns {any[]}
 */
function localProjects() {
  return [
    { id: 'mm2', title: { es: 'mm2', en: 'mm2' }, summary: { es: 'Una app.', en: 'An app.' }, roles: ['mobile', 'devops'] },
    { id: 'kipu', title: { es: 'Kipu', en: 'Kipu' }, summary: { es: 'Finanzas.', en: 'Finances.' }, roles: ['mobile'] },
  ];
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

describe('valid files', () => {
  it('accepts the committed profile.yaml', () => {
    expect(() => validate('profile', loadYaml('content/profile.yaml'), 'content/profile.yaml')).not.toThrow();
  });

  it('accepts the committed projects.yaml', () => {
    expect(() => validate('projects', loadYaml('content/projects.yaml'), 'content/projects.yaml')).not.toThrow();
  });

  it('accepts the committed overrides.yaml and applies defaults', () => {
    const overrides = validate('overrides', { repos: [{ repo: 'lain', order: 2 }] }, 'content/overrides.yaml');
    expect(overrides.autoInclude).toBe(false);
    expect(overrides.maxAgeMonths).toBe(12);
    expect(overrides.hide).toEqual([]);
    expect(() => validate('overrides', loadYaml('content/overrides.yaml'), 'content/overrides.yaml')).not.toThrow();
  });
});

describe('missing translation', () => {
  it('names the file, the entry and the language in profile.yaml', () => {
    const profile = loadYaml('content/profile.yaml');
    delete profile.skills[0].title.en;
    expect(errorsOf(() => validate('profile', profile, 'content/profile.yaml'))).toEqual([
      'content/profile.yaml: skills[phone].title.en: missing the English (en) text',
    ]);
  });

  it('names the file, the entry and the language in projects.yaml', () => {
    const projects = localProjects();
    delete projects[0].summary.es;
    expect(errorsOf(() => validate('projects', projects, 'content/projects.yaml'))).toEqual([
      'content/projects.yaml: [mm2].summary.es: missing the Spanish (es) text',
    ]);
  });

  it('names the file, the entry and the language in overrides.yaml', () => {
    const overrides = loadYaml('content/overrides.yaml');
    overrides.repos[0].bigLabel = { es: 'del NIST' };
    expect(errorsOf(() => validate('overrides', overrides, 'content/overrides.yaml'))).toEqual([
      `content/overrides.yaml: repos[${overrides.repos[0].repo}].bigLabel.en: missing the English (en) text`,
    ]);
  });
});

describe('other invalid content', () => {
  it('rejects an unknown role and names the entry and the role', () => {
    const projects = localProjects();
    projects[1].roles = ['devops', 'backend'];
    const [message] = errorsOf(() => validate('projects', projects, 'content/projects.yaml'));
    expect(message).toContain('content/projects.yaml: [kipu].roles[1]: unknown value "backend"');
  });

  it('rejects an unknown icon key and names the entry and the icon', () => {
    const overrides = { repos: [{ repo: 'lain', icon: 'rocket' }] };
    const [message] = errorsOf(() => validate('overrides', overrides, 'content/overrides.yaml'));
    expect(message).toContain('content/overrides.yaml: repos[lain].icon: unknown value "rocket"');
  });

  it('rejects a title given as a plain string', () => {
    const projects = localProjects();
    projects[0].title = 'mm2';
    expect(errorsOf(() => validate('projects', projects, 'content/projects.yaml'))).toEqual([
      'content/projects.yaml: [mm2].title: must be { es, en }, not a plain string',
    ]);
  });

  it('rejects an unknown field, so a typo does not go unnoticed', () => {
    const overrides = { repos: [{ repo: 'lain', feature: true }] };
    expect(errorsOf(() => validate('overrides', overrides, 'content/overrides.yaml'))).toEqual([
      'content/overrides.yaml: repos[lain]: unknown field "feature"',
    ]);
  });

  it('rejects a repo that is both hidden and curated', () => {
    const overrides = { hide: ['lain'], repos: [{ repo: 'lain' }] };
    expect(errorsOf(() => validate('overrides', overrides, 'content/overrides.yaml'))).toEqual([
      'content/overrides.yaml: repos[lain].repo: "lain" is also in hide: keep one',
    ]);
  });

  it('rejects a bigLabel without a big figure', () => {
    const overrides = { repos: [{ repo: 'lain', bigLabel: { es: 'de RAM', en: 'of RAM' } }] };
    expect(errorsOf(() => validate('overrides', overrides, 'content/overrides.yaml'))).toEqual([
      'content/overrides.yaml: repos[lain].bigLabel: bigLabel needs a big figure',
    ]);
  });

  it('requires the path year in both languages (Hoy / Today)', () => {
    const profile = loadYaml('content/profile.yaml');
    profile.path[3].year = 'Hoy';
    expect(errorsOf(() => validate('profile', profile, 'content/profile.yaml'))).toEqual([
      'content/profile.yaml: path[3].year: must be { es, en }, not a plain string',
    ]);
    profile.path[3].year = { es: 'Hoy' };
    expect(errorsOf(() => validate('profile', profile, 'content/profile.yaml'))).toEqual([
      'content/profile.yaml: path[3].year.en: missing the English (en) text',
    ]);
  });
});

describe('empty values saved by Pages CMS', () => {
  it('treats empty strings, empty objects and, in override entries, empty lists as not set', () => {
    const raw = {
      maxAgeMonths: 12,
      hide: [],
      repos: [{ repo: 'lain', title: { es: '', en: '' }, big: '', roles: [], icon: '', links: { demo: '' }, order: null }],
    };
    expect(validate('overrides', raw, 'content/overrides.yaml')).toEqual({
      autoInclude: false,
      maxAgeMonths: 12,
      hide: [],
      repos: [{ repo: 'lain' }],
    });
  });

  it('still reports a half-filled translation', () => {
    const raw = { repos: [{ repo: 'lain', summary: { es: 'Asistente offline.', en: '' } }] };
    expect(errorsOf(() => validate('overrides', raw, 'content/overrides.yaml'))).toEqual([
      'content/overrides.yaml: repos[lain].summary.en: missing the English (en) text',
    ]);
  });

  it('reports a required text left empty', () => {
    const projects = localProjects();
    projects[0].title = '';
    expect(errorsOf(() => validate('projects', projects, 'content/projects.yaml'))).toEqual([
      'content/projects.yaml: [mm2].title: is required',
    ]);
  });
});
