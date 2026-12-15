// Pure merge logic for design.md D3 steps 3-7: filters, derived fields, hide, overrides, sorting, checks.
import { rolesFromTopics } from './roles-map.mjs';
import { ContentError } from './schema.mjs';
import { GITHUB_LOGIN } from './github.mjs';

/** @typedef {import('./github.mjs').Repo} Repo */
/** @typedef {import('zod').output<typeof import('./schema.mjs').overridesFileSchema>} Overrides */
/** @typedef {import('zod').output<typeof import('./schema.mjs').projectsFileSchema>} LocalProjects */
/** @typedef {import('zod').output<typeof import('./schema.mjs').contentProjectSchema>} Project */

/**
 * @param {string} pushedAt ISO date
 * @param {Date} now
 * @param {number} maxAgeMonths
 */
export function isRecent(pushedAt, now, maxAgeMonths) {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - maxAgeMonths);
  return new Date(pushedAt) >= cutoff;
}

/**
 * Automatic inclusion: public (already filtered by the query), not a fork, not archived, has a description,
 * pushed within the age limit.
 * @param {Repo} repo @param {Date} now @param {number} maxAgeMonths
 */
export function passesFilters(repo, now, maxAgeMonths) {
  return !repo.isFork && !repo.isArchived && repo.description !== '' && isRecent(repo.pushedAt, now, maxAgeMonths);
}

/** @param {string[]} items case-insensitive dedupe, first spelling wins */
function dedupe(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = item.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Drops empty link values ("" means "not set").
 * @param {Record<string, string | undefined> | undefined} links
 * @returns {Project['links']}
 */
function cleanLinks(links) {
  return Object.fromEntries(Object.entries(links ?? {}).filter(([, value]) => typeof value === 'string' && value !== ''));
}

/** @param {Repo} repo @returns {Project} */
export function deriveProject(repo) {
  return {
    id: repo.name,
    source: 'github',
    title: { es: repo.name, en: repo.name },
    summary: { es: repo.description, en: repo.description },
    roles: rolesFromTopics(repo.topics),
    stack: dedupe([...repo.languages, ...repo.topics]),
    featured: false,
    links: cleanLinks({ repo: repo.url, site: repo.homepage }),
    pushedAt: repo.pushedAt,
    stars: repo.stars,
  };
}

/**
 * Each field the entry sets replaces the derived value; `links` merges key by key.
 * @param {Project} project @param {Overrides['repos'][number]} entry @returns {Project}
 */
export function applyOverride(project, entry) {
  const { repo: _repo, links, ...fields } = entry;
  /** @type {Partial<Project>} */
  const defined = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  return { ...project, ...defined, featured: fields.featured ?? project.featured, links: { ...project.links, ...cleanLinks(links) } };
}

/** Featured first, then `order` ascending, then last push newest first, then id. @param {Project} a @param {Project} b */
export function compareProjects(a, b) {
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  const ao = a.order ?? Number.POSITIVE_INFINITY;
  const bo = b.order ?? Number.POSITIVE_INFINITY;
  if (ao !== bo) return ao < bo ? -1 : 1;
  const byPush = (b.pushedAt ?? '').localeCompare(a.pushedAt ?? '');
  return byPush || a.id.localeCompare(b.id);
}

/**
 * @param {{ repos: Repo[] | null, overrides: Overrides, projects: LocalProjects, now: Date }} input
 * @returns {{ projects: Project[], notes: { untranslated: string[], unchecked: boolean } }}
 */
export function buildProjects({ repos, overrides, projects, now }) {
  /** @type {string[]} */
  const errors = [];
  const file = 'content/overrides.yaml';
  const byName = new Map((repos ?? []).map((repo) => [repo.name, repo]));

  if (repos) {
    for (const name of overrides.hide) {
      if (!byName.has(name)) errors.push(`${file}: hide: "${name}" is not a public repo of ${GITHUB_LOGIN}`);
    }
    for (const entry of overrides.repos) {
      if (!byName.has(entry.repo)) errors.push(`${file}: repos[${entry.repo}]: "${entry.repo}" is not a public repo of ${GITHUB_LOGIN}`);
    }
  }

  const hidden = new Set(overrides.hide);
  const entries = new Map(overrides.repos.map((entry) => [entry.repo, entry]));
  /** @type {Project[]} */
  const fromGitHub = [];
  /** @type {string[]} */
  const untranslated = [];

  for (const repo of repos ?? []) {
    if (hidden.has(repo.name)) continue;
    const entry = entries.get(repo.name);
    // Without an entry, a repo shows only when autoInclude is on and it passes the filters.
    if (!entry && !(overrides.autoInclude && passesFilters(repo, now, overrides.maxAgeMonths))) continue;
    const project = entry ? applyOverride(deriveProject(repo), entry) : deriveProject(repo);
    if (!project.summary.es || !project.summary.en) {
      errors.push(`${file}: repos[${repo.name}]: the repo has no GitHub description, so the entry must set summary`);
    } else if (!entry?.summary) {
      untranslated.push(repo.name);
    }
    fromGitHub.push(project);
  }

  /** @type {Project[]} */
  const local = projects.map((project) => ({
    ...project,
    source: /** @type {const} */ ('local'),
    stack: project.stack ?? [],
    featured: project.featured ?? false,
    links: cleanLinks(project.links),
  }));

  const included = new Set(fromGitHub.map((project) => project.id));
  for (const project of local) {
    if (included.has(project.id)) {
      errors.push(
        `content/projects.yaml: [${project.id}]: the id equals the included repo "${project.id}"; curate it in ${file} instead`,
      );
    }
  }

  if (errors.length) throw new ContentError(errors);
  return {
    projects: [...local, ...fromGitHub].sort(compareProjects),
    notes: { untranslated: untranslated.sort(), unchecked: repos === null },
  };
}
