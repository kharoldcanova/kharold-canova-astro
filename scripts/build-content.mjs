// Generates src/data/content.json from content/*.yaml and the owner's public GitHub repos (design.md D3).
// Usage: npm run content   (set GITHUB_TOKEN to refresh the repo snapshot from GitHub)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parse, YAMLParseError } from 'yaml';
import { loadRepos } from './github.mjs';
import { buildProjects } from './merge.mjs';
import { ContentError, validate } from './schema.mjs';

const ROOT = new URL('../', import.meta.url);

/**
 * @param {URL} root
 * @param {string} file path relative to the repo root
 */
async function readYaml(root, file) {
  const text = await readFile(new URL(file, root), 'utf8');
  try {
    return parse(text);
  } catch (error) {
    if (error instanceof YAMLParseError) throw new ContentError([`${file}: ${error.message}`]);
    throw error;
  }
}

/**
 * @param {{ root?: URL, token?: string, fetchImpl?: typeof fetch, now?: Date, log?: Pick<Console, 'warn' | 'info'> }} [options]
 */
export async function buildContent({
  root = ROOT,
  token = process.env.GITHUB_TOKEN,
  fetchImpl = globalThis.fetch,
  now = new Date(),
  log = console,
} = {}) {
  const profile = validate('profile', await readYaml(root, 'content/profile.yaml'), 'content/profile.yaml');
  const local = validate('projects', await readYaml(root, 'content/projects.yaml'), 'content/projects.yaml');
  const overrides = validate('overrides', await readYaml(root, 'content/overrides.yaml'), 'content/overrides.yaml');

  await mkdir(new URL('src/data/', root), { recursive: true });
  const { repos, source } = await loadRepos({
    token,
    snapshotPath: new URL('src/data/github-repos.json', root),
    fetchImpl,
    log,
  });

  const { projects, notes } = buildProjects({ repos, overrides, projects: local, now });
  const content = validate('content', { profile, projects }, 'src/data/content.json');
  await writeFile(new URL('src/data/content.json', root), `${JSON.stringify(content, null, 2)}\n`);

  const fromGitHub = projects.filter((p) => p.source === 'github').length;
  log.info(`[content] wrote src/data/content.json: ${projects.length} projects (${fromGitHub} from GitHub, repos from ${source})`);
  if (notes.unchecked) log.warn('[content] warning: repo names in content/overrides.yaml were not checked (no repo data)');
  if (notes.untranslated.length) {
    log.info(
      `[content] note: shown with the untranslated GitHub description (add summary in content/overrides.yaml): ${notes.untranslated.join(', ')}`,
    );
  }
  return content;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildContent().catch((error) => {
    if (error instanceof ContentError) {
      console.error(`[content] invalid content, the build stops here:\n${error.messages.map((m) => `  - ${m}`).join('\n')}`);
    } else {
      console.error(error);
    }
    process.exitCode = 1;
  });
}
