// Task 5.3 (JS budget) and task 5.4 (token audit): the checks wired into `npm run build` and `npm run check`.
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { auditTokens, auditText } from '../../scripts/audit-tokens.mjs';
import { checkBudget, measurePage } from '../../scripts/check-js-budget.mjs';
import { captureLog } from './helpers.mjs';

describe('JS budget (5.3)', () => {
  const page = `<html><head>
    <script>document.documentElement.classList.add('js')</script>
    <script type="application/ld+json">{"@type":"Person","name":"${'x'.repeat(5000)}"}</script>
    <script type="application/json" id="lens-data">[${'1,'.repeat(5000)}1]</script>
    <script type="module" src="/_astro/island.js"></script>
  </head></html>`;

  it('counts inline and external scripts, not JSON data blocks', () => {
    const result = measurePage(page, (src) => (src === '/_astro/island.js' ? 'console.log("island")' : undefined));
    expect(result.scripts).toBe(2);
    expect(result.bytes).toBeLessThan(200);
    expect(result.gzipped).toBeGreaterThan(0);
  });

  it('reports zero for a page without scripts', () => {
    expect(measurePage('<p>no scripts</p>', () => undefined)).toEqual({ bytes: 0, gzipped: 0, scripts: 0 });
  });

  /** @param {string} code */
  function distWith(code) {
    const dir = mkdtempSync(join(tmpdir(), 'budget-'));
    mkdirSync(join(dir, '_astro'));
    writeFileSync(join(dir, '_astro', 'island.js'), code);
    writeFileSync(join(dir, 'index.html'), '<script type="module" src="/_astro/island.js"></script>');
    return pathToFileURL(`${dir}/`);
  }

  it('fails when the gzipped JS is over the limit and passes under it', () => {
    // Random-looking code so gzip cannot shrink it below the 1 KB limit.
    const code = Array.from({ length: 400 }, (_, i) => `var v${i}=${(i * 7919) % 104729};`).join('');
    const distDir = distWith(code);
    const over = captureLog();
    expect(checkBudget({ distDir, pages: ['index.html'], limitKb: 1, log: over.log })).toBe(false);
    expect(over.error.join('\n')).toMatch(/index\.html: .* over the 1 KB limit/);
    const under = captureLog();
    expect(checkBudget({ distDir, pages: ['index.html'], limitKb: 50, log: under.log })).toBe(true);
    expect(under.error).toEqual([]);
  });

  it('stops with a clear message when the page was not built', () => {
    expect(() => checkBudget({ distDir: distWith(''), pages: ['missing.html'], log: captureLog().log })).toThrow(/run astro build first/);
  });
});

describe('token audit (5.4)', () => {
  it('finds color literals and shadows in style blocks and style attributes', () => {
    const astro = `<a href="#work">Work</a>\n<div style="color: #fff">x</div>\n<style>.x { box-shadow: 0 0 1px; color: hsl(0 0% 0%); }</style>`;
    expect(auditText(astro, 'src/components/X.astro')).toEqual([
      'src/components/X.astro: hex color "#fff"',
      'src/components/X.astro: rgb()/hsl() color "hsl("',
      'src/components/X.astro: box-shadow "box-shadow:"',
    ]);
  });

  it('does not mistake in-page anchors or token references for colors', () => {
    const astro = `<a href="#contact">Contact</a><style>.x { color: var(--primary); }</style>`;
    expect(auditText(astro, 'src/components/X.astro')).toEqual([]);
  });

  it('reads a whole .css file', () => {
    expect(auditText('.x { background: rgba(0, 0, 0, 0.5); }', 'src/styles/x.css')).toHaveLength(1);
  });

  it('skips tokens.css and flags a literal planted anywhere else under src/', () => {
    const root = mkdtempSync(join(tmpdir(), 'tokens-'));
    mkdirSync(join(root, 'src/styles'), { recursive: true });
    mkdirSync(join(root, 'src/components'), { recursive: true });
    writeFileSync(join(root, 'src/styles/tokens.css'), ':root { --primary: #1F4FD8; }');
    writeFileSync(join(root, 'src/components/Clean.astro'), '<style>.x { color: var(--primary); }</style>');
    expect(auditTokens({ root })).toEqual([]);
    writeFileSync(join(root, 'src/components/Planted.astro'), '<style>.x { color: #1F4FD8; }</style>');
    expect(auditTokens({ root })).toEqual(['src/components/Planted.astro: hex color "#1F4FD8"']);
  });

  it('passes on this repo', () => {
    expect(auditTokens()).toEqual([]);
  });
});
