// Task 3.6: typed accessors in src/lib/content.ts (K shapes).
import { describe, expect, it } from 'vitest';
import content from '../../src/data/content.json';
import {
  boldParts,
  getProfile,
  getProjects,
  getRoleLabel,
  getUi,
  localize,
  localePath,
  projectActions,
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

  it('bolds the first segment when the text starts with **', () => {
    expect(boldParts('**Full stack** and **DevOps**.')).toEqual([
      { text: 'Full stack', strong: true },
      { text: ' and ', strong: false },
      { text: 'DevOps', strong: true },
      { text: '.', strong: false },
    ]);
  });
});

describe('accessors', () => {
  it('localizes the profile and the interface text', () => {
    expect(getProfile('en').contact.medium).toBe('https://medium.com/@kharoldcanova');
    expect(getProfile('es').hero.stats[0]!.value).toBe('4 años');
    expect(getProfile('es').skills).toHaveLength(6);
    expect(getProfile('es').path[3]?.year).toBe('Hoy');
    expect(getProfile('en').path[3]?.year).toBe('Today');
    expect(getUi('es').nav.contact).toBe('Contacto');
    expect(getUi('es').roleLabels.ai).toBe('IA');
  });

  it('resolves role labels per language', () => {
    expect(getRoleLabel('es', 'ai')).toBe('IA');
    expect(getRoleLabel('en', 'ai')).toBe('AI');
    expect(getRoleLabel('es', 'mobile')).toBe('Mobile');
  });

  it('gives each project its roles label, resolved icon and the buttons of its card', () => {
    const projects = getProjects('es');
    const site = projects.find((p) => p.id === 'kharold-canova');
    expect(site?.title).toBe('kharold-canova-flutter');
    expect(site?.rolesLabel).toBe('Full stack · Mobile');
    expect(site?.icon).toBe('web');
    expect(site?.actions).toEqual([{ kind: 'repo', href: 'https://github.com/kharoldcanova/kharold-canova', label: 'GitHub' }]);
    expect(getProjects('en').find((p) => p.id === 'ia-sql')?.rolesLabel).toBe('AI · Full stack');
    // A demo comes first, then the repo.
    expect(projects.find((p) => p.id === 'pqc-flutter-demo')?.actions).toEqual([
      { kind: 'open', href: 'https://kharoldcanova.github.io/pqc-flutter-demo/', label: 'Ver demo' },
      { kind: 'repo', href: 'https://github.com/kharoldcanova/pqc-flutter-demo', label: 'GitHub' },
    ]);
    // No real link, no button.
    expect(projects.find((p) => p.id === 'mm2')?.actions).toEqual([]);
  });

  it('labels a site or case study "Ir al proyecto" and a demo "Ver demo"', () => {
    expect(projectActions('es', { site: 'https://a.dev' })).toEqual([{ kind: 'open', href: 'https://a.dev', label: 'Ir al proyecto' }]);
    expect(projectActions('en', { caseStudy: 'https://a.dev/c' })[0]?.label).toBe('Open project');
    expect(projectActions('en', { demo: 'https://a.dev/d', site: 'https://a.dev' })).toEqual([
      { kind: 'open', href: 'https://a.dev/d', label: 'Live demo' },
    ]);
  });

  it('falls back to a role-based icon when a project sets none', () => {
    expect(projectIcon({ roles: ['ai'] })).toBe('ai');
    expect(projectIcon({ roles: ['mobile', 'ai'] })).toBe('phone');
    expect(projectIcon({ roles: [] })).toBe('db');
  });

  it('lists every project once, in the curated order', () => {
    expect(getProjects('es').map((p) => p.id)).toEqual([
      'mm2',
      'ia-sql',
      'rag-chatbot',
      'pqc-flutter-demo',
      'pandora',
      'kharold-canova',
      'llms-webbrowser',
      'myagent',
      'backup-glpi-drive',
      'design-md',
      'asistente',
      'telegram-ollama-bot',
      'kipu',
    ]);
    expect(getProjects('en')).toHaveLength(content.projects.length);
  });

  it('builds the home path for each language', () => {
    expect(localePath('es')).toBe('/');
    expect(localePath('en')).toBe('/en/');
  });
});
