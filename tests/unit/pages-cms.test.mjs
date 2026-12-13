// Task 3.5 (a): every key of the content files is declared in a Pages CMS form, so a save never drops data.
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { loadYaml } from './helpers.mjs';

/** @typedef {{ name: string, type?: string, fields?: Field[], list?: unknown }} Field */
/** @typedef {{ name: string, type: string, path: string, list?: boolean, fields: Field[] }} Entry */

const config = parse(readFileSync(new URL('../../.pages.yml', import.meta.url), 'utf8'));
/** @type {Entry[]} */
const entries = config.content;

/** @param {Field[]} fields @param {string} prefix @returns {Set<string>} */
function declaredPaths(fields, prefix = '') {
  const paths = new Set();
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    paths.add(path);
    if (field.type === 'object' && field.fields) for (const p of declaredPaths(field.fields, path)) paths.add(p);
  }
  return paths;
}

/** @param {unknown} node @param {string} prefix @returns {string[]} key paths, list indices left out */
function dataPaths(node, prefix = '') {
  if (Array.isArray(node)) return node.flatMap((item) => dataPaths(item, prefix));
  if (!node || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return [path, ...dataPaths(value, path)];
  });
}

describe('.pages.yml', () => {
  it('keeps keys a form does not declare', () => {
    expect(config.settings.content.merge).toBe(true);
  });

  it('has one file entry for each content file', () => {
    expect(entries.map((e) => [e.type, e.path])).toEqual([
      ['file', 'content/profile.yaml'],
      ['file', 'content/overrides.yaml'],
      ['file', 'content/projects.yaml'],
    ]);
    for (const entry of entries) expect(existsSync(new URL(`../../${entry.path}`, import.meta.url))).toBe(true);
  });

  it('edits projects.yaml as a top-level list', () => {
    expect(entries.find((e) => e.path === 'content/projects.yaml')?.list).toBe(true);
  });

  it.each(entries.map((e) => [e.path, e]))('declares every key of %s', (path, entry) => {
    const declared = declaredPaths(/** @type {Entry} */ (entry).fields);
    const missing = [...new Set(dataPaths(loadYaml(String(path))))].filter((p) => !declared.has(p));
    expect(missing).toEqual([]);
  });

  it('declares optional bilingual fields in override entries as not required', () => {
    const repos = entries.find((e) => e.path === 'content/overrides.yaml')?.fields.find((f) => f.name === 'repos');
    const bilingual = (repos?.fields ?? []).filter((f) => f.fields?.some((sub) => sub.name === 'es'));
    expect(bilingual.map((f) => f.name)).toEqual(['title', 'summary', 'bigLabel']);
    for (const field of bilingual) for (const sub of field.fields ?? []) expect(sub).not.toHaveProperty('required');
  });
});
