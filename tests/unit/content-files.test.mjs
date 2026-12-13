// Task 3.2: the committed content files are complete in both languages.
import { describe, expect, it } from 'vitest';
import { loadYaml } from './helpers.mjs';

/**
 * Lists the paths of objects that have one of `es` / `en` but not the other.
 * @param {unknown} node @param {string} path @returns {string[]}
 */
function halfTranslated(node, path = '') {
  if (Array.isArray(node)) return node.flatMap((item, i) => halfTranslated(item, `${path}[${i}]`));
  if (!node || typeof node !== 'object') return [];
  const record = /** @type {Record<string, unknown>} */ (node);
  const own = 'es' in record !== 'en' in record ? [path || '(root)'] : [];
  return [...own, ...Object.entries(record).flatMap(([key, value]) => halfTranslated(value, path ? `${path}.${key}` : key))];
}

describe.each(['content/profile.yaml', 'content/projects.yaml', 'content/overrides.yaml'])('%s', (file) => {
  it('has an en sibling for every es field and the reverse', () => {
    expect(halfTranslated(loadYaml(file))).toEqual([]);
  });
});
