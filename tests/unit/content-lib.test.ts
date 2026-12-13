// Task 3.6: typed accessors in src/lib/content.ts.
import { describe, expect, it } from 'vitest';
import content from '../../src/data/content.json';
import { formatPeriod, getLenses, getProfile, getProjects, getUi, localize, localePath } from '../../src/lib/content';

describe('localize', () => {
  it('replaces every { es, en } pair, nested and in lists, and keeps other values', () => {
    const value = { a: { es: 'hola', en: 'hi' }, list: [{ t: { es: 'uno', en: 'one' }, n: 1 }], id: 'x' };
    expect(localize(value, 'en')).toEqual({ a: 'hi', list: [{ t: 'one', n: 1 }], id: 'x' });
  });
});

describe('dates', () => {
  it('formats periods per language', () => {
    expect(formatPeriod('2023-09', '2026-09', 'es', 'hoy')).toBe('sep 2023 – sep 2026');
    expect(formatPeriod('2023-09', '2026-09', 'en', 'present')).toBe('Sep 2023 – Sep 2026');
    expect(formatPeriod('2022-01', undefined, 'es', 'hoy')).toBe('ene 2022 – hoy');
  });
});

describe('accessors', () => {
  it('localizes the profile and the interface text', () => {
    expect(getProfile('en').location).toBe('Piura, Peru');
    expect(getProfile('es').experience[0]?.period).toBe('sep 2023 – sep 2026');
    expect(getUi('es').nav.write).toBe('Escríbeme');
    expect(getUi('es').sections.certifications).toBe('Certificaciones');
  });

  it('counts projects per lens, with every project under "all"', () => {
    const lenses = getLenses('es');
    expect(lenses.map((l) => l.id)).toEqual(['all', 'ai', 'fullstack', 'devops', 'mobile']);
    expect(lenses[0]?.count).toBe(content.projects.length);
    const ai = content.projects.filter((p) => p.lenses.includes('ai')).length;
    expect(lenses.find((l) => l.id === 'ai')?.count).toBe(ai);
  });

  it('gives each project its chips and the link its tile opens', () => {
    const projects = getProjects('en');
    const lain = projects.find((p) => p.id === 'lain');
    expect(lain?.chips).toEqual([
      { id: 'ai', label: 'AI' },
      { id: 'mobile', label: 'mobile' },
    ]);
    expect(lain?.href).toBe('https://github.com/kharoldcanova/lain');
    expect(projects.find((p) => p.id === 'mm2')?.href).toBeUndefined();
  });

  it('builds the home path for each language', () => {
    expect(localePath('es')).toBe('/');
    expect(localePath('en')).toBe('/en/');
  });
});
