// Task 3.1: one schema for profile.yaml, projects.yaml and overrides.yaml.
import { describe, expect, it } from 'vitest';
import { ContentError, validate } from '../../scripts/schema.mjs';
import { loadYaml } from './helpers.mjs';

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
    expect(overrides.maxAgeMonths).toBe(12);
    expect(overrides.hide).toEqual([]);
    expect(() => validate('overrides', loadYaml('content/overrides.yaml'), 'content/overrides.yaml')).not.toThrow();
  });
});

describe('missing translation', () => {
  it('names the file, the entry and the language in profile.yaml', () => {
    const profile = loadYaml('content/profile.yaml');
    delete profile.experience[0].role.en;
    expect(errorsOf(() => validate('profile', profile, 'content/profile.yaml'))).toEqual([
      'content/profile.yaml: experience[Mil Mujeres Legal Services].role.en: missing the English (en) text',
    ]);
  });

  it('names the file, the entry and the language in projects.yaml', () => {
    const projects = loadYaml('content/projects.yaml');
    delete projects[0].summary.es;
    expect(errorsOf(() => validate('projects', projects, 'content/projects.yaml'))).toEqual([
      'content/projects.yaml: [mm2].summary.es: missing the Spanish (es) text',
    ]);
  });

  it('names the file, the entry and the language in overrides.yaml', () => {
    const overrides = loadYaml('content/overrides.yaml');
    overrides.repos[0].bigLabel = { es: 'de RAM' };
    expect(errorsOf(() => validate('overrides', overrides, 'content/overrides.yaml'))).toEqual([
      'content/overrides.yaml: repos[lain].bigLabel.en: missing the English (en) text',
    ]);
  });
});

describe('other invalid content', () => {
  it('rejects an unknown lens and names the entry and the lens', () => {
    const projects = loadYaml('content/projects.yaml');
    projects[1].lenses = ['devops', 'backend'];
    const [message] = errorsOf(() => validate('projects', projects, 'content/projects.yaml'));
    expect(message).toContain('content/projects.yaml: [it-automation].lenses[1]: unknown value "backend"');
  });

  it('rejects a title given as a plain string', () => {
    const projects = loadYaml('content/projects.yaml');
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

  it('keeps "Ahora estoy aprendiendo" to five dated items', () => {
    const profile = loadYaml('content/profile.yaml');
    const item = { date: '2026-12', text: { es: 'Algo', en: 'Something' } };
    profile.nowLearning = Array.from({ length: 6 }, () => item);
    expect(errorsOf(() => validate('profile', profile, 'content/profile.yaml'))).toEqual([
      'content/profile.yaml: nowLearning: keep at most 5 items',
    ]);
    profile.nowLearning = [{ ...item, date: '2026-13' }];
    expect(errorsOf(() => validate('profile', profile, 'content/profile.yaml'))[0]).toContain('nowLearning[2026-13].date');
  });

  it('requires the five lenses with "all" first', () => {
    const profile = loadYaml('content/profile.yaml');
    profile.lenses = profile.lenses.slice(1);
    const messages = errorsOf(() => validate('profile', profile, 'content/profile.yaml'));
    expect(messages).toContain('content/profile.yaml: lenses[ai].id: the first lens must be "all"');
    expect(messages).toContain('content/profile.yaml: lenses: missing the "all" lens');
  });
});

describe('empty values saved by Pages CMS', () => {
  it('treats empty strings, empty objects and, in override entries, empty lists as not set', () => {
    const raw = {
      maxAgeMonths: 12,
      hide: [],
      repos: [{ repo: 'lain', title: { es: '', en: '' }, big: '', lenses: [], stack: [], links: { demo: '' }, order: null }],
    };
    expect(validate('overrides', raw, 'content/overrides.yaml')).toEqual({ maxAgeMonths: 12, hide: [], repos: [{ repo: 'lain' }] });
  });

  it('still reports a half-filled translation', () => {
    const raw = { repos: [{ repo: 'lain', summary: { es: 'Asistente offline.', en: '' } }] };
    expect(errorsOf(() => validate('overrides', raw, 'content/overrides.yaml'))).toEqual([
      'content/overrides.yaml: repos[lain].summary.en: missing the English (en) text',
    ]);
  });

  it('reports a required text left empty', () => {
    const projects = loadYaml('content/projects.yaml');
    projects[0].status = '';
    expect(errorsOf(() => validate('projects', projects, 'content/projects.yaml'))).toEqual([
      'content/projects.yaml: [mm2].status: is required',
    ]);
  });
});
