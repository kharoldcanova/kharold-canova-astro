// GitHub topic → lens. This is the only place to extend the table (design.md D3).
// A repo whose topics match nothing here shows only under the `all` lens.
import { LENS_IDS } from './schema.mjs';

/** @type {Record<import('./schema.mjs').Lens, string[]>} */
export const LENS_MAP = {
  ai: ['ai', 'llm', 'rag', 'ollama', 'applied-ai', 'edge-ai', 'local-llm', 'local-ai', 'inteligencia-artificial'],
  fullstack: ['laravel', 'fastapi', 'vue', 'react', 'api'],
  devops: ['docker', 'ci', 'github-actions', 'linux'],
  mobile: ['flutter', 'android', 'ios', 'dart'],
};

/**
 * @param {string[]} topics
 * @returns {Array<import('./schema.mjs').Lens>} lenses in the canonical order
 */
export function lensesFromTopics(topics) {
  const lower = new Set(topics.map((t) => t.toLowerCase()));
  return LENS_IDS.filter((lens) => LENS_MAP[lens].some((topic) => lower.has(topic)));
}
