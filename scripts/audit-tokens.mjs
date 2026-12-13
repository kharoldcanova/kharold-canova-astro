// Fails `npm run check` when a color literal or a box-shadow appears outside src/styles/tokens.css
// (task 5.4, DESIGN.md rules 1 and 6 and section 5). It reads CSS in .css files, <style> blocks and
// style="" attributes, so in-page anchors such as href="#work" are not mistaken for colors.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RULES = [
  { name: 'hex color', pattern: /#[0-9a-fA-F]{3,8}\b/g },
  { name: 'rgb()/hsl() color', pattern: /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi },
  { name: 'box-shadow', pattern: /\bbox-shadow\s*:/gi },
];

/** @param {string} text @param {string} file @returns {string} the CSS parts of a file */
export function cssOf(text, file) {
  if (file.endsWith('.css')) return text;
  const blocks = [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1] ?? '');
  const inline = [...text.matchAll(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/gi)].map((m) => m[2] ?? '');
  return [...blocks, ...inline].join('\n');
}

/** @param {string} text @param {string} file @returns {string[]} one message per finding */
export function auditText(text, file) {
  const css = cssOf(text, file);
  return RULES.flatMap(({ name, pattern }) => [...css.matchAll(pattern)].map((m) => `${file}: ${name} "${m[0]}"`));
}

/** @param {string} dir @returns {string[]} */
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(astro|css)$/.test(name) ? [path] : [];
  });
}

/** @param {{ root?: string }} [options] */
export function auditTokens({ root = fileURLToPath(new URL('../', import.meta.url)) } = {}) {
  const tokens = join(root, 'src/styles/tokens.css');
  return files(join(root, 'src'))
    .filter((path) => path !== tokens)
    .flatMap((path) => auditText(readFileSync(path, 'utf8'), relative(root, path)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const findings = auditTokens();
  if (findings.length) {
    console.error(`[tokens] use the tokens in src/styles/tokens.css instead:\n${findings.map((f) => `  - ${f}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    console.info('[tokens] no color literals or shadows outside src/styles/tokens.css');
  }
}
