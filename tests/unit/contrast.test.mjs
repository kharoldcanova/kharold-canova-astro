// Keeps DESIGN.md section 2.1 and src/styles/tokens.css in sync, and every text/background pair at WCAG AA.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const design = readFileSync(new URL('../../DESIGN.md', import.meta.url), 'utf8');
const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');

const [lightCss = '', darkCss = ''] = css.split('[data-theme="dark"]');

/** @param {string} block @param {string} token */
function cssValue(block, token) {
  const match = block.match(new RegExp(`${token}:\\s*(#[0-9a-fA-F]{6})`));
  return match?.[1]?.toLowerCase();
}

const rows = [...design.matchAll(/^\| `(--[a-z-]+)` \| `(#[0-9A-Fa-f]{6})` \| `(#[0-9A-Fa-f]{6})` \|/gm)].map(
  ([, token = '', light = '', dark = '']) => ({ token, light: light.toLowerCase(), dark: dark.toLowerCase() }),
);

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

describe('design tokens', () => {
  it('reads the color table from DESIGN.md', () => {
    expect(rows.length).toBeGreaterThanOrEqual(14);
  });

  it.each(rows.filter((r) => r.token !== '--focus-ring'))('$token matches DESIGN.md in both themes', (row) => {
    expect(cssValue(lightCss, row.token)).toBe(row.light);
    expect(cssValue(darkCss, row.token)).toBe(row.dark);
  });

  /** @type {Record<'light' | 'dark', Record<string, string>>} */
  const palette = {
    light: Object.fromEntries(rows.map((r) => [r.token, r.light])),
    dark: Object.fromEntries(rows.map((r) => [r.token, r.dark])),
  };

  // [foreground, background, minimum ratio]: text pairs need 4.5, focus ring and status dot need 3.
  const pairs = [
    ['--text-primary', '--bg-base', 4.5],
    ['--text-primary', '--bg-surface', 4.5],
    ['--text-primary', '--bg-elevated', 4.5],
    ['--text-secondary', '--bg-base', 4.5],
    ['--text-secondary', '--bg-surface', 4.5],
    ['--text-secondary', '--bg-elevated', 4.5],
    ['--primary', '--bg-base', 4.5],
    ['--primary', '--bg-surface', 4.5],
    ['--primary', '--primary-soft', 4.5],
    ['--on-primary', '--primary', 4.5],
    ['--focus-ring', '--bg-base', 3],
    ['--focus-ring', '--bg-surface', 3],
    ['--success', '--primary-soft', 3],
  ];

  for (const theme of /** @type {const} */ (['light', 'dark'])) {
    it.each(pairs)(`${theme}: %s on %s reaches %s:1`, (fg, bg, min) => {
      const colors = palette[theme];
      const ratio = contrast(colors[String(fg)] ?? '', colors[String(bg)] ?? '');
      expect(ratio).toBeGreaterThanOrEqual(Number(min));
    });
  }
});
