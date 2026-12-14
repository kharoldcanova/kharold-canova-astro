// GitHub topic → role. This is the only place to extend the table (design.md D3).
// A repo whose topics match nothing here carries no roles: its card simply shows no roles
// label. Roles never filter the page; they only label a featured project card.
import { ROLE_IDS } from './schema.mjs';

/** @type {Record<import('./schema.mjs').Role, string[]>} */
export const ROLE_MAP = {
  ai: ['ai', 'llm', 'rag', 'ollama', 'applied-ai', 'edge-ai', 'local-llm', 'local-ai', 'inteligencia-artificial'],
  fullstack: ['laravel', 'fastapi', 'vue', 'react', 'api'],
  devops: ['docker', 'ci', 'github-actions', 'linux'],
  mobile: ['flutter', 'android', 'ios', 'dart'],
};

/**
 * @param {string[]} topics
 * @returns {Array<import('./schema.mjs').Role>} roles in the canonical order
 */
export function rolesFromTopics(topics) {
  const lower = new Set(topics.map((t) => t.toLowerCase()));
  return ROLE_IDS.filter((role) => ROLE_MAP[role].some((topic) => lower.has(topic)));
}
