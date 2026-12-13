// One schema for every content file (design.md D3). Validation errors name the file, the entry and the field.
import { z } from 'zod';

export const LENS_IDS = /** @type {const} */ (['ai', 'fullstack', 'devops', 'mobile']);
export const ALL_LENS_IDS = /** @type {const} */ (['all', ...LENS_IDS]);
export const STATUSES = /** @type {const} */ (['active', 'wip', 'archived']);
export const SECTION_IDS = /** @type {const} */ (['work', 'learning', 'experience', 'stack', 'contact']);

/** @typedef {(typeof LENS_IDS)[number]} Lens */

const text = z.string().trim().min(1, 'must not be empty');
/** Every visible text is a `{ es, en }` pair. */
export const bilingual = z.strictObject({ es: text, en: text });
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'must be a year and month like 2026-09');
const optionalUrl = z.union([z.literal(''), z.url()]);
const repoName = z.string().regex(/^[A-Za-z0-9._-]+$/, 'must be a GitHub repo name');
const lens = z.enum(LENS_IDS);

const links = z.strictObject({
  repo: optionalUrl.optional(),
  site: optionalUrl.optional(),
  demo: optionalUrl.optional(),
  caseStudy: optionalUrl.optional(),
});

const media = z.strictObject({ poster: optionalUrl.optional() });

const projectFields = {
  title: bilingual,
  summary: bilingual,
  big: text.optional(),
  bigLabel: bilingual.optional(),
  lenses: z.array(lens),
  stack: z.array(text),
  featured: z.boolean().optional(),
  order: z.number().int().optional(),
  status: z.enum(STATUSES),
  links: links.optional(),
  media: media.optional(),
};

/** @param {{ big?: string, bigLabel?: unknown }} entry @param {z.RefinementCtx} ctx */
function bigLabelNeedsBig(entry, ctx) {
  if (entry.bigLabel && !entry.big) {
    ctx.addIssue({ code: 'custom', path: ['bigLabel'], message: 'bigLabel needs a big figure' });
  }
}

/**
 * @param {string} key
 * @returns {(list: Array<Record<string, unknown>>, ctx: z.RefinementCtx) => void}
 */
function uniqueBy(key) {
  return (list, ctx) => {
    const seen = new Set();
    list.forEach((item, index) => {
      const value = item[key];
      if (seen.has(value)) ctx.addIssue({ code: 'custom', path: [index, key], message: `duplicate ${key} "${value}"` });
      seen.add(value);
    });
  };
}

export const projectSchema = z
  .strictObject({ id: z.string().regex(/^[a-z0-9-]+$/, 'must be lowercase letters, digits and dashes'), ...projectFields })
  .superRefine(bigLabelNeedsBig);

export const projectsFileSchema = z.array(projectSchema).superRefine(uniqueBy('id'));

export const overrideSchema = z
  .strictObject({ repo: repoName, ...z.strictObject(projectFields).partial().shape })
  .superRefine(bigLabelNeedsBig);

export const overridesFileSchema = z
  .strictObject({
    maxAgeMonths: z.number().int().min(1).max(120).default(12),
    hide: z.array(repoName).default([]),
    repos: z.array(overrideSchema).default([]),
  })
  .superRefine((file, ctx) => {
    uniqueBy('repo')(file.repos, ctx);
    const hidden = new Set(file.hide);
    file.repos.forEach((entry, index) => {
      if (hidden.has(entry.repo)) {
        ctx.addIssue({ code: 'custom', path: ['repos', index, 'repo'], message: `"${entry.repo}" is also in hide: keep one` });
      }
    });
  });

const lensCopy = z.strictObject({
  id: z.enum(ALL_LENS_IDS),
  label: bilingual,
  short: bilingual,
  hint: bilingual,
  headline: bilingual,
  sub: bilingual,
  stats: z.array(z.strictObject({ value: bilingual, label: bilingual })).length(3, 'must have exactly 3 figures'),
  stack: z.array(text).min(1),
});

const uiSchema = z.strictObject({
  skipLink: bilingual,
  nav: z.strictObject({ work: bilingual, stack: bilingual, cv: bilingual, write: bilingual }),
  language: z.strictObject({ label: bilingual, name: bilingual }),
  theme: bilingual,
  lensPanel: bilingual,
  cases: z.strictObject({ one: bilingual, other: bilingual }),
  sections: z.strictObject({
    work: bilingual,
    learning: bilingual,
    experience: bilingual,
    education: bilingual,
    certifications: bilingual,
    stack: bilingual,
    contact: bilingual,
  }),
  contactLead: bilingual,
  present: bilingual,
  ask: z.strictObject({
    button: bilingual,
    close: bilingual,
    title: bilingual,
    lead: bilingual,
    questions: z.array(z.strictObject({ text: bilingual, target: z.enum(SECTION_IDS) })).min(1).max(6),
    fallback: bilingual,
  }),
});

export const profileSchema = z.strictObject({
  name: text,
  monogram: text,
  location: bilingual,
  availability: bilingual,
  cv: bilingual,
  jobTitles: z.array(text).min(1),
  contact: z.strictObject({
    email: z.email(),
    github: z.url(),
    linkedin: z.url(),
    medium: z.url().optional(),
    line: bilingual,
  }),
  seo: z.strictObject({ title: bilingual, description: bilingual }),
  ui: uiSchema,
  lenses: z.array(lensCopy).superRefine((list, ctx) => {
    uniqueBy('id')(list, ctx);
    if (list[0]?.id !== 'all') ctx.addIssue({ code: 'custom', path: [0, 'id'], message: 'the first lens must be "all"' });
    const ids = new Set(list.map((l) => l.id));
    for (const id of ALL_LENS_IDS) {
      if (!ids.has(id)) ctx.addIssue({ code: 'custom', path: [], message: `missing the "${id}" lens` });
    }
  }),
  nowLearning: z
    .array(z.strictObject({ date: yearMonth, text: bilingual, link: z.url().optional() }))
    .max(5, 'keep at most 5 items'),
  experience: z.array(
    z.strictObject({
      company: text,
      role: bilingual,
      location: bilingual,
      start: yearMonth,
      end: yearMonth.optional(),
      highlights: z.array(bilingual).min(1),
    }),
  ),
  education: z.array(z.strictObject({ school: text, degree: bilingual, period: text })),
  certifications: z.array(z.strictObject({ issuer: text, year: z.number().int(), title: bilingual })),
});

/** The project shape written to src/data/content.json after merging. */
export const contentProjectSchema = z.strictObject({
  id: z.string(),
  source: z.enum(['github', 'local']),
  ...projectFields,
  featured: z.boolean(),
  links: z.strictObject({
    repo: z.url().optional(),
    site: z.url().optional(),
    demo: z.url().optional(),
    caseStudy: z.url().optional(),
  }),
  pushedAt: z.string().optional(),
  stars: z.number().int().optional(),
});

export const contentSchema = z.strictObject({
  profile: profileSchema,
  projects: z.array(contentProjectSchema),
});

const SCHEMAS = {
  profile: profileSchema,
  projects: projectsFileSchema,
  overrides: overridesFileSchema,
  content: contentSchema,
};

export class ContentError extends Error {
  /** @param {string[]} messages */
  constructor(messages) {
    super(messages.join('\n'));
    this.name = 'ContentError';
    this.messages = messages;
  }
}

const LABEL_KEYS = ['id', 'repo', 'company', 'school', 'issuer', 'date'];

/**
 * Builds "file: entry.field: message" from a zod issue, naming list entries by their id, repo or company.
 * @param {string} file
 * @param {unknown} data
 * @param {z.core.$ZodIssue} issue
 */
function formatIssue(file, data, issue) {
  /** @type {unknown} */
  let node = data;
  let where = '';
  for (const key of issue.path) {
    if (typeof key === 'number') {
      const item = Array.isArray(node) ? node[key] : undefined;
      const record = item && typeof item === 'object' ? /** @type {Record<string, unknown>} */ (item) : {};
      const labelKey = LABEL_KEYS.find((k) => typeof record[k] === 'string' || typeof record[k] === 'number');
      where += labelKey ? `[${record[labelKey]}]` : `[${key}]`;
    } else {
      where += where ? `.${String(key)}` : String(key);
    }
    node = node && typeof node === 'object' ? /** @type {Record<PropertyKey, unknown>} */ (node)[key] : undefined;
  }
  const last = issue.path.at(-1);
  let message = issue.message;
  if (issue.code === 'invalid_type' && issue.input === undefined && (last === 'es' || last === 'en')) {
    message = `missing the ${last === 'es' ? 'Spanish (es)' : 'English (en)'} text`;
  } else if ((issue.code === 'invalid_type' || issue.code === 'invalid_value') && issue.input === undefined) {
    message = 'is required';
  } else if (issue.code === 'invalid_type' && issue.expected === 'object' && typeof issue.input === 'string') {
    message = 'must be { es, en }, not a plain string';
  } else if (issue.code === 'invalid_value') {
    message = `unknown value ${JSON.stringify(issue.input)} (expected one of: ${issue.values.join(', ')})`;
  } else if (issue.code === 'unrecognized_keys') {
    message = `unknown field ${issue.keys.map((k) => `"${k}"`).join(', ')}`;
  }
  return `${file}: ${where || '(file)'}: ${message}`;
}

/**
 * Treats "" and null as "not set", and drops objects left empty, because Pages CMS may save untouched
 * fields as empty values (design.md D7). With `dropEmptyLists`, an empty list also counts as "not set".
 * @param {unknown} value
 * @param {{ dropEmptyLists?: boolean }} [options]
 * @returns {unknown} undefined when nothing is left
 */
export function pruneEmpty(value, { dropEmptyLists = false } = {}) {
  if (value === '' || value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const items = value.map((item) => pruneEmpty(item) ?? {});
    return dropEmptyLists && items.length === 0 ? undefined : items;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([key, child]) => [key, pruneEmpty(child, { dropEmptyLists })])
      .filter(([, child]) => child !== undefined);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value;
}

/** @param {keyof typeof SCHEMAS} kind @param {unknown} data */
function normalize(kind, data) {
  if (kind === 'content' || !data || typeof data !== 'object') return data;
  const pruned = pruneEmpty(data) ?? (Array.isArray(data) ? [] : {});
  if (kind === 'overrides' && !Array.isArray(pruned)) {
    const file = /** @type {Record<string, unknown>} */ (pruned);
    if (Array.isArray(file.repos)) {
      file.repos = file.repos.map((entry) => pruneEmpty(entry, { dropEmptyLists: true }) ?? {});
    }
  }
  return pruned;
}

/**
 * Validates one parsed content file and returns its data with defaults applied.
 * @template {keyof typeof SCHEMAS} K
 * @param {K} kind
 * @param {unknown} data
 * @param {string} file
 * @returns {z.output<(typeof SCHEMAS)[K]>}
 */
export function validate(kind, data, file) {
  data = normalize(kind, data);
  const result = SCHEMAS[kind].safeParse(data, { reportInput: true });
  if (result.success) return /** @type {z.output<(typeof SCHEMAS)[K]>} */ (result.data);
  throw new ContentError(result.error.issues.map((issue) => formatIssue(file, data, issue)));
}
