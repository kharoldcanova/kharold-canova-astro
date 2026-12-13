// Typed, localized access to src/data/content.json. Components read content only through this module.
import type { z } from 'zod';
import { contentSchema } from '../../scripts/schema.mjs';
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

/** "sep 2023" / "Sep 2023": the first three letters of the month name, then the year. */
export function formatMonth(yearMonth: string, locale: Locale): string {
  const [year, month] = yearMonth.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1));
  const name = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(date);
  const short = locale === 'en' ? name.slice(0, 3) : name.slice(0, 3).toLowerCase();
  return `${short} ${year}`;
}

export function formatPeriod(start: string, end: string | undefined, locale: Locale, present: string): string {
  return `${formatMonth(start, locale)} – ${end ? formatMonth(end, locale) : present}`;
}

export type LensId = Content['profile']['lenses'][number]['id'];
export type Project = ReturnType<typeof getProjects>[number];
export type Lens = ReturnType<typeof getLenses>[number];

export function getProfile(locale: Locale) {
  const { ui: _ui, lenses: _lenses, nowLearning, experience, ...profile } = content.profile;
  const ui = getUi(locale);
  return {
    ...localize(profile, locale),
    nowLearning: [...nowLearning]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((item) => ({ ...localize(item, locale), dateLabel: formatMonth(item.date, locale) })),
    experience: experience.map((job) => ({
      ...localize(job, locale),
      period: formatPeriod(job.start, job.end, locale, ui.present),
    })),
  };
}

export function getUi(locale: Locale) {
  return localize(content.profile.ui, locale);
}

/** The five lenses in button order, each with the number of projects tagged with it (`all`: every project). */
export function getLenses(locale: Locale) {
  return content.profile.lenses.map((lens) => ({
    ...localize(lens, locale),
    count: lens.id === 'all' ? content.projects.length : content.projects.filter((p) => p.lenses.some((l) => l === lens.id)).length,
  }));
}

/** Projects in display order, localized, with the lens chips and the link a tile opens. */
export function getProjects(locale: Locale) {
  const shortNames = new Map(content.profile.lenses.map((lens) => [lens.id, lens.short[locale]]));
  return content.projects.map((project) => {
    const { links } = project;
    return {
      ...localize(project, locale),
      chips: project.lenses.map((id) => ({ id, label: shortNames.get(id) ?? id })),
      href: links.caseStudy ?? links.demo ?? links.site ?? links.repo,
    };
  });
}
