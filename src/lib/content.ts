// Typed, localized access to src/data/content.json. Components read content only through this module.
import type { z } from 'zod';
import { ACCENT_IDS, contentSchema, ICONS } from '../../scripts/schema.mjs';
import raw from '../data/content.json';

export type Locale = 'es' | 'en';
export const LOCALES: readonly Locale[] = ['es', 'en'];

type Content = z.output<typeof contentSchema>;
type Bilingual = { es: string; en: string };

/** Replaces every `{ es, en }` pair in T with a string. */
export type Localized<T> = T extends Bilingual
  ? string
  : T extends readonly (infer U)[]
    ? Localized<U>[]
    : T extends object
      ? { [K in keyof T]: Localized<T[K]> }
      : T;

// Validated again here so a hand-edited content.json cannot reach the page in a broken shape.
const content: Content = contentSchema.parse(raw);

function isBilingual(value: unknown): value is Bilingual {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && keys.includes('es') && keys.includes('en');
}

export function localize<T>(value: T, locale: Locale): Localized<T> {
  if (isBilingual(value)) return value[locale] as Localized<T>;
  if (Array.isArray(value)) return value.map((item) => localize(item, locale)) as Localized<T>;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, locale)])) as Localized<T>;
  }
  return value as Localized<T>;
}

/** URL of the home page in a language: Spanish at the root, English under /en/. */
export function localePath(locale: Locale): string {
  return locale === 'es' ? '/' : '/en/';
}

export interface TextPart {
  text: string;
  strong: boolean;
}

/**
 * Splits a localized intro on `**` markers: odd segments are the bold roles.
 * The markers live in the data (profile.yaml), so components never hardcode copy.
 */
export function boldParts(text: string): TextPart[] {
  // Parity is taken before dropping empty segments, so a text that starts with ** still bolds the right part.
  return text
    .split('**')
    .map((part, index) => ({ text: part, strong: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}

export type Project = ReturnType<typeof getProjects>[number];
export type Profile = ReturnType<typeof getProfile>;

/** Localized profile (identity, hero, skills, path, contact, seo) without the `ui` texts. */
export function getProfile(locale: Locale) {
  const { ui: _ui, ...profile } = content.profile;
  return localize(profile, locale);
}

export function getUi(locale: Locale) {
  return localize(content.profile.ui, locale);
}

export type SocialId = 'linkedin' | 'github' | 'medium';

/** The social profiles, in display order, with the label from `ui.buttons` (hero and footer share it). */
export function getSocialLinks(locale: Locale): { id: SocialId; label: string; href: string }[] {
  const { contact } = content.profile;
  const { buttons } = getUi(locale);
  const ids: SocialId[] = ['linkedin', 'github', 'medium'];
  return ids.map((id) => ({ id, label: buttons[id], href: contact[id] }));
}

/** Display label for one role id in a language, e.g. `ai` → "IA" / "AI". */
export function getRoleLabel(locale: Locale, role: (typeof content.projects)[number]['roles'][number]): string {
  return content.profile.ui.roleLabels[role][locale];
}

/**
 * Icon key for a project's circle: the one set in the data, else a default from its roles
 * (mobile → phone, ai → ai, fullstack → web, devops → ops, otherwise db).
 */
export function projectIcon(project: { icon?: string; roles: readonly string[] }): string {
  if (project.icon) return project.icon;
  if (project.roles.includes('mobile')) return 'phone';
  if (project.roles.includes('ai')) return 'ai';
  if (project.roles.includes('fullstack')) return 'web';
  if (project.roles.includes('devops')) return 'ops';
  return 'db';
}

export interface ProjectAction {
  kind: 'open' | 'repo';
  href: string;
  label: string;
}

/**
 * The buttons a project card shows (DESIGN.md 3.6), in order: "Ver demo" for a demo, else
 * "Ir al proyecto" for a site or case study; then "GitHub" for the repo. No real link, no button.
 */
export function projectActions(locale: Locale, links: (typeof content.projects)[number]['links']): ProjectAction[] {
  const { buttons } = content.profile.ui;
  const actions: ProjectAction[] = [];
  const open = links.demo ?? links.site ?? links.caseStudy;
  if (open) actions.push({ kind: 'open', href: open, label: (links.demo ? buttons.demo : buttons.openProject)[locale] });
  if (links.repo) actions.push({ kind: 'repo', href: links.repo, label: buttons.github[locale] });
  return actions;
}

/** Projects in display order, localized, with a roles label and the buttons of its card. */
export function getProjects(locale: Locale) {
  return content.projects.map((project) => {
    const rolesLabel = project.roles.map((role) => getRoleLabel(locale, role)).join(' · ');
    return {
      ...localize(project, locale),
      rolesLabel,
      icon: projectIcon(project),
      actions: projectActions(locale, project.links),
    };
  });
}

export { ACCENT_IDS, ICONS };
