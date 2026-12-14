// Keeps DESIGN.md section 2.1 and src/styles/tokens.css in sync, and every K text/background pair at WCAG AA.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const design = readFileSync(new URL('../../DESIGN.md', import.meta.url), 'utf8');
const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');

/** @param {string} block @param {string} token */
function cssValue(block, token) {
  const match = block.match(new RegExp(`${token}:\\s*(#[0-9a-fA-F]{6})`));
  return match?.[1]?.toLowerCase();
}

/**
 * The CSS block for a selector such as `[data-accent="verde"]` or `:root`.
 * @param {string} selector
 */
function cssBlock(selector) {
  const start = css.indexOf(selector);
  if (start < 0) return '';
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return css.slice(open, close);
}

// Base table rows in DESIGN.md 2.1: | `--token` | `#HEX` | …
const baseRows = [...design.matchAll(/^\| `(--[a-z0-9-]+)` \| `(#[0-9A-Fa-f]{6})` \|/gm)].map(
  ([, token = '', value = '']) => ({ token, value: value.toLowerCase() }),
);

// Accent table rows: | Azul (por defecto) | `azul` | `#accent` | `#on` | `#ink` | `#onDark` |
const ACCENTS = ['azul', 'naranja', 'verde', 'rojo'];
/** @type {Record<string, Record<string, string>>} */
const designAccents = {};
for (const line of design.split('\n')) {
  const name = ACCENTS.find((a) => line.includes(`| \`${a}\` |`));
  if (!name) continue;
  const hexes = [...line.matchAll(/`(#[0-9A-Fa-f]{6})`/g)].map((m) => (m[1] ?? '').toLowerCase());
  const [accent = '', onAccent = '', accentInk = '', accentOnDark = ''] = hexes;
  designAccents[name] = { '--accent': accent, '--on-accent': onAccent, '--accent-ink': accentInk, '--accent-on-dark': accentOnDark };
}

// Published ratios in DESIGN.md 2.1, per accent in ACCENTS order.
/** @type {Record<string, number[]>} */
const publishedRatios = {};
const ratioRows = /** @type {ReadonlyArray<readonly [string, string]>} */ ([
  ['inkOnPaper', '| `--accent-ink` sobre `--paper`'],
  ['onAccent', '| `--on-accent` sobre `--accent`'],
  ['onDark', '| `--accent-on-dark` sobre `--ink`'],
  ['accent', '| `--accent` sobre `--paper`'],
]);
for (const [key, line] of ratioRows) {
  const row = design.split('\n').find((l) => l.startsWith(line));
  publishedRatios[key] = [...(row ?? '').matchAll(/(\d+\.\d+):1/g)].slice(0, 4).map((m) => Number(m[1]));
}

/** @param {string} hex */
function luminance(hex) {
  const channels = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {string} a @param {string} b */
function contrast(a, b) {
  const hi = Math.max(luminance(a), luminance(b));
  const lo = Math.min(luminance(a), luminance(b));
  return (hi + 0.05) / (lo + 0.05);
}

const rootBlock = cssBlock(':root');
/** @param {string} token */
const baseValue = (token) => cssValue(rootBlock, token) ?? '';

describe('design tokens (K)', () => {
  it('reads the base and accent tables from DESIGN.md', () => {
    expect(baseRows.length).toBeGreaterThanOrEqual(10);
    expect(Object.keys(designAccents).sort()).toEqual([...ACCENTS].sort());
    for (const key of ['inkOnPaper', 'onAccent', 'onDark', 'accent']) {
      expect(publishedRatios[key]).toHaveLength(4);
    }
  });

  it.each(baseRows)('$token matches DESIGN.md in tokens.css :root', (row) => {
    expect(baseValue(row.token)).toBe(row.value);
  });

  it.each([
    ['--success', '#166534'],
    ['--warning', '#92400e'],
    ['--error', '#b91c1c'],
  ])('reserved token %s matches DESIGN.md and tokens.css', (token, value) => {
    expect(design).toContain(`\`${token}\` \`${value.toUpperCase()}\``);
    expect(baseValue(token)).toBe(value);
  });

  it('has no dark-theme selector and selects accents by data-accent', () => {
    expect(css).not.toContain('[data-theme');
    for (const name of ACCENTS) {
      expect(css).toContain(`[data-accent="${name}"]`);
    }
  });

  // Base pairs: AA normal text on paper / on ink.
  const basePairs = [
    ['--ink', '--paper'],
    ['--text-2', '--paper'],
    ['--text-3', '--paper'],
    ['--text-4', '--paper'],
    ['--text-on-ink', '--ink'],
    ['--text-on-ink-2', '--ink'],
    ['--text-on-ink-3', '--ink'],
  ];
  it.each(basePairs)('%s on %s reaches AA normal (4.5:1)', (fg, bg) => {
    expect(contrast(baseValue(fg), baseValue(bg))).toBeGreaterThanOrEqual(4.5);
  });

  for (const [index, name] of ACCENTS.entries()) {
    const block = cssBlock(`[data-accent="${name}"]`);
    const values = Object.fromEntries(Object.keys(designAccents[name] ?? {}).map((t) => [t, cssValue(block, t) ?? '']));
    const pairRatios = {
      /** @type {[string, string, number, number]} */ inkOnPaper: [values['--accent-ink'] ?? '', baseValue('--paper'), 4.5, publishedRatios['inkOnPaper']?.[index] ?? 0],
      /** @type {[string, string, number, number]} */ onAccent: [values['--on-accent'] ?? '', values['--accent'] ?? '', 4.5, publishedRatios['onAccent']?.[index] ?? 0],
      /** @type {[string, string, number, number]} */ onDark: [values['--accent-on-dark'] ?? '', baseValue('--ink'), 4.5, publishedRatios['onDark']?.[index] ?? 0],
      // --accent is text only at >=48px (hero name): AA large text is 3:1.
      /** @type {[string, string, number, number]} */ accent: [values['--accent'] ?? '', baseValue('--paper'), 3, publishedRatios['accent']?.[index] ?? 0],
    };

    describe(`accent ${name}`, () => {
      it('matches DESIGN.md values', () => {
        expect(values).toEqual(designAccents[name]);
      });

      it.each(Object.entries(pairRatios))('%s reaches its AA threshold and matches the published ratio', (_key, [fg, bg, min, published]) => {
        const ratio = contrast(fg, bg);
        expect(ratio).toBeGreaterThanOrEqual(min);
        expect(Math.round(ratio * 100) / 100).toBe(published);
      });
    });
  }
});
