// One schema for every content file (design.md D3). Validation errors name the file, the entry and the field.
import { z } from 'zod';

export const ROLE_IDS = /** @type {const} */ (['ai', 'fullstack', 'devops', 'mobile']);
export const ICONS = /** @type {const} */ (['phone', 'web', 'ai', 'ops', 'eye', 'db', 'server', 'bolt', 'lock', 'mic', 'chat', 'pen']);
export const ACCENT_IDS = /** @type {const} */ (['azul', 'naranja', 'verde', 'rojo']);

/** @typedef {(typeof ROLE_IDS)[number]} Role */
/** @typedef {(typeof ICONS)[number]} Icon */
/** @typedef {(typeof ACCENT_IDS)[number]} Accent */

const text = z.string().trim().min(1, 'must not be empty');
/** Every visible text is a `{ es, en }` pair. */
export const bilingual = z.strictObject({ es: text, en: text });
const optionalUrl = z.union([z.literal(''), z.url()]);
const repoName = z.string().regex(/^[A-Za-z0-9._-]+$/, 'must be a GitHub repo name');
const role = z.enum(ROLE_IDS);
const icon = z.enum(ICONS);

const links = z.strictObject({
  repo: optionalUrl.optional(),
  site: optionalUrl.optional(),
  demo: optionalUrl.optional(),
  caseStudy: optionalUrl.optional(),
});

/**
 * Fields a project file entry (projects.yaml or an overrides.yaml repo entry) may set.
 * `stack` is derived from GitHub for repos; set it to replace that list, or to give one to a local project.
 */
const projectFields = {
  title: bilingual,
  summary: bilingual,
  big: text.optional(),
  bigLabel: bilingual.optional(),
  roles: z.array(role),
  featured: z.boolean().optional(),
  order: z.number().int().optional(),
  icon: icon.optional(),
  stack: z.array(text).optional(),
  links: links.optional(),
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
    // false: only the repos with an entry in `repos` are shown. true: every repo that passes the filters too.
    autoInclude: z.boolean().default(false),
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

const skillSchema = z.strictObject({
  icon,
  title: bilingual,
  text: bilingual,
  tools: z.array(text).min(1),
});

const pathItemSchema = z.strictObject({
  year: bilingual,
  title: bilingual,
  text: bilingual,
});

const uiSchema = z.strictObject({
  skipLink: bilingual,
  nav: z.strictObject({ label: bilingual, what: bilingual, projects: bilingual, path: bilingual, contact: bilingual }),
  language: z.strictObject({ label: bilingual, name: bilingual }),
  sections: z.strictObject({
    skills: bilingual,
    projects: bilingual,
    projectsSubtitle: bilingual,
    featuredProjects: bilingual,
    otherProjects: bilingual,
    path: bilingual,
    contactTitle: bilingual,
  }),
  buttons: z.strictObject({
    downloadCv: bilingual,
    linkedin: bilingual,
    github: bilingual,
    medium: bilingual,
    email: bilingual,
    openProject: bilingual,
    demo: bilingual,
    sendEmail: bilingual,
  }),
  theme: z.strictObject({ dark: bilingual }),
  roleLabels: z.strictObject({ ai: bilingual, fullstack: bilingual, devops: bilingual, mobile: bilingual }),
  images: z.strictObject({ portraitAlt: bilingual, pathAlt: bilingual }),
  footer: z.strictObject({ navLabel: bilingual, linksLabel: bilingual, backToTop: bilingual }),
});

export const profileSchema = z.strictObject({
  name: text,
  cv: bilingual,
  jobTitles: z.array(text).min(1),
  hero: z.strictObject({
    intro: bilingual,
    stats: z.array(z.strictObject({ value: bilingual, label: bilingual })).min(1).max(4),
    now: z.strictObject({ label: bilingual, text: bilingual }).optional(),
  }),
  skills: z.array(skillSchema).min(1),
  path: z.array(pathItemSchema),
  contact: z.strictObject({
    email: z.email(),
    github: z.url(),
    linkedin: z.url(),
    medium: z.url(),
    response: bilingual,
    mail: z.strictObject({ subject: bilingual, body: bilingual }),
  }),
  seo: z.strictObject({ title: bilingual, description: bilingual }),
  ui: uiSchema,
});

/** The project shape written to src/data/content.json after merging. */
export const contentProjectSchema = z
  .strictObject({
    id: z.string(),
    source: z.enum(['github', 'local']),
    title: bilingual,
    summary: bilingual,
    big: text.optional(),
    bigLabel: bilingual.optional(),
    roles: z.array(role),
    stack: z.array(text),
    featured: z.boolean(),
    order: z.number().int().optional(),
    icon: icon.optional(),
    links: z.strictObject({
      repo: z.url().optional(),
      site: z.url().optional(),
      demo: z.url().optional(),
      caseStudy: z.url().optional(),
    }),
    pushedAt: z.string().optional(),
    stars: z.number().int().optional(),
  })
  .superRefine(bigLabelNeedsBig);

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

const LABEL_KEYS = ['id', 'repo', 'icon'];

/**
 * Builds "file: entry.field: message" from a zod issue, naming list entries by their id, repo or icon.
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
