// Task 4.4 and AGENTS.md: no project title or lens headline is written in src/; they come from content.json.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../src/', import.meta.url));
const content = JSON.parse(readFileSync(join(root, 'data/content.json'), 'utf8'));

/** @param {string} dir @returns {string[]} */
function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'data' ? [] : sourceFiles(path);
    return /\.(astro|ts|css)$/.test(name) ? [path] : [];
  });
}

const sources = sourceFiles(root).map((path) => ({ path, text: readFileSync(path, 'utf8') }));

describe('copy lives in content.json, not in src/', () => {
  const phrases = [
    ...content.projects.flatMap((/** @type {{ title: { es: string, en: string } }} */ p) => [p.title.es, p.title.en]),
    ...content.profile.lenses.flatMap((/** @type {{ headline: { es: string, en: string } }} */ l) => [l.headline.es, l.headline.en]),
    content.profile.contact.email,
  ];

  it.each([...new Set(phrases)])('"%s" is not hardcoded', (phrase) => {
    const hits = sources.filter((file) => file.text.includes(phrase)).map((file) => file.path);
    expect(hits).toEqual([]);
  });
});
