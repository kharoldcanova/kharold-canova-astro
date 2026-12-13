// Fails the build when the home page ships more than the JS budget, gzipped (task 5.3, AGENTS.md: < 50 KB).
// Counts external scripts and inline executable scripts; JSON data blocks (lens data, JSON-LD) are not code.
// Usage: node scripts/check-js-budget.mjs   (JS_BUDGET_KB overrides the limit)
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const DATA_TYPES = /type\s*=\s*["']application\/(ld\+)?json["']/i;

/**
 * @param {string} html the page
 * @param {(src: string) => string | undefined} readScript returns an external script's code
 * @returns {{ bytes: number, gzipped: number, scripts: number }}
 */
export function measurePage(html, readScript) {
  let code = '';
  let scripts = 0;
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attributes = '', body = ''] = match;
    if (DATA_TYPES.test(attributes)) continue;
    const src = attributes.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    const script = src ? readScript(src) : body;
    if (script) {
      code += `${script}\n`;
      scripts += 1;
    }
  }
  const buffer = Buffer.from(code);
  return { bytes: buffer.length, gzipped: code ? gzipSync(buffer, { level: 9 }).length : 0, scripts };
}

/** @param {{ distDir?: URL, pages?: string[], limitKb?: number, log?: Pick<Console, 'info' | 'error'> }} [options] */
export function checkBudget({
  distDir = new URL('../dist/', import.meta.url),
  pages = ['index.html', 'en/index.html'],
  limitKb = Number(process.env.JS_BUDGET_KB ?? 50),
  log = console,
} = {}) {
  let ok = true;
  for (const page of pages) {
    const file = new URL(page, distDir);
    if (!existsSync(file)) throw new Error(`[budget] ${page} not found: run astro build first`);
    const result = measurePage(readFileSync(file, 'utf8'), (src) => {
      const local = new URL(`.${src.startsWith('/') ? src : `/${src}`}`, distDir);
      return existsSync(local) ? readFileSync(local, 'utf8') : undefined;
    });
    const kb = (result.gzipped / 1024).toFixed(2);
    if (result.gzipped > limitKb * 1024) {
      ok = false;
      log.error(`[budget] ${page}: ${kb} KB of gzipped JS in ${result.scripts} scripts, over the ${limitKb} KB limit`);
    } else {
      log.info(`[budget] ${page}: ${kb} KB of gzipped JS in ${result.scripts} scripts (limit ${limitKb} KB)`);
    }
  }
  return ok;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!checkBudget()) process.exitCode = 1;
}
