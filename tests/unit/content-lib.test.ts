// Task 3.6: typed accessors in src/lib/content.ts (K shapes).
import { describe, expect, it } from 'vitest';
import content from '../../src/data/content.json';
import {
  boldParts,
  getFeaturedProjects,
  getProfile,
  getProjects,
  getRestProjects,
  getRoleLabel,
  getUi,
  localize,
  localePath,
  projectIcon,
} from '../../src/lib/content';

describe('localize', () => {
  it('replaces every { es, en } pair, nested and in lists, and keeps other values', () => {
    const value = { a: { es: 'hola', en: 'hi' }, list: [{ t: { es: 'uno', en: 'one' }, n: 1 }], id: 'x' };
    expect(localize(value, 'en')).toEqual({ a: 'hi', list: [{ t: 'one', n: 1 }], id: 'x' });
  });
});

describe('boldParts', () => {
  it('marks the ** segments as strong and keeps the rest plain', () => {
    expect(boldParts('Desarrollador **full stack** y **DevOps**.')).toEqual([
      { text: 'Desarrollador ', strong: false },
      { text: 'full stack', strong: true },
      { text: ' y ', strong: false },
      { text: 'DevOps', strong: true },
      { text: '.', strong: false },
    ]);
  });
});

describe('accessors', () => {
  it('localizes the profile and the interface text', () => {
    expect(getProfile('en').contact.location).toContain('Piura, Peru');
    expect(getProfile('es').hero.stat.value).toBe('4 años');
    expect(getProfile('es').skills).toHaveLength(4);
    expect(getProfile('es').path[3]?.year).toBe('Hoy');
    expect(getProfile('en').path[3]?.year).toBe('Today');
    expect(getUi('es').accent.label).toBe('Color de hoy');
    expect(getUi('es').roleLabels.ai).toBe('IA');
  });

  it('resolves role labels per language', () => {
    expect(getRoleLabel('es', 'ai')).toBe('IA');
    expect(getRoleLabel('en', 'ai')).toBe('AI');
    expect(getRoleLabel('es', 'mobile')).toBe('Mobile');
  });

  it('gives each project its roles label, resolved icon and the link its card opens', () => {
    const projects = getProjects('es');
    const lain = projects.find((p) => p.id === 'lain');
    expect(lain?.rolesLabel).toBe('IA · Mobile');
    expect(lain?.icon).toBe('eye');
    expect(lain?.href).toBe('https://github.com/kharoldcanova/lain');
    expect(getProjects('en').find((p) => p.id === 'lain')?.rolesLabel).toBe('AI · Mobile');
    expect(projects.find((p) => p.id === 'mm2')?.href).toBeUndefined();
    expect(projects.find((p) => p.id === 'mm2')?.icon).toBe('phone');
  });

  it('falls back to a role-based icon when a project sets none', () => {
    expect(projectIcon({ roles: ['ai'] })).toBe('ai');
    expect(projectIcon({ roles: ['mobile', 'ai'] })).toBe('phone');
    expect(projectIcon({ roles: [] })).toBe('db');
  });

  it('splits featured cards from the rest, keeping every project exactly once', () => {
    const featured = getFeaturedProjects('es');
    const rest = getRestProjects('es');
    expect(featured.map((p) => p.id)).toEqual(['mm2', 'lain', 'ia-sql']);
    expect(featured.map((p) => p.id).concat(rest.map((p) => p.id))).toHaveLength(content.projects.length);
    expect(new Set(featured.map((p) => p.id).concat(rest.map((p) => p.id))).size).toBe(content.projects.length);
  });

  it('builds the home path for each language', () => {
    expect(localePath('es')).toBe('/');
    expect(localePath('en')).toBe('/en/');
  });
});
