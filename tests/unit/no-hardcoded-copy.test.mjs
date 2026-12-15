// Task 4.4 and AGENTS.md: no project title, skill, path or hero copy is written in src/; it comes from content.json.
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
    ...content.profile.skills.flatMap(
      (/** @type {{ title: { es: string, en: string }, text: { es: string, en: string }, tools: string[] }} */ s) => [
        s.title.es,
        s.title.en,
        s.text.es,
        s.text.en,
        s.tools.join(' · '),
      ],
    ),
    ...content.profile.path.flatMap(
      (/** @type {{ title: { es: string, en: string }, text: { es: string, en: string } }} */ row) => [
        row.title.es,
        row.title.en,
        row.text.es,
        row.text.en,
      ],
    ),
    content.profile.hero.intro.es.replaceAll('**', ''),
    content.profile.hero.intro.en.replaceAll('**', ''),
    content.profile.contact.email,
  ];

  it.each([...new Set(phrases)])('"%s" is not hardcoded', (phrase) => {
    const hits = sources.filter((file) => file.text.includes(phrase)).map((file) => file.path);
    expect(hits).toEqual([]);
  });
});
