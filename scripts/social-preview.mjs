// Renders public/social-preview.png (1200x630, DESIGN.md 3.9) from content.json and tokens.css with Playwright.
// Fixed azul accent: a shared image cannot depend on the visit. Run by hand after changing the name or job titles.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import config from '../astro.config.mjs';

const root = new URL('../', import.meta.url);
const content = JSON.parse(readFileSync(new URL('src/data/content.json', root), 'utf8'));
const tokens = readFileSync(new URL('src/styles/tokens.css', root), 'utf8');
/** @param {string} path a font file in node_modules, inlined as a data URL */
const font = (path) => `data:font/woff2;base64,${readFileSync(new URL(`node_modules/${path}`, root)).toString('base64')}`;

/** @param {string} text */
const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** @param {string} title */
const titleSpan = (title) => `<span>${escape(title)}</span>`;

const { name, jobTitles } = content.profile;
const domain = new URL(config.site ?? '').host;
const nameWords = name.toUpperCase().split(' ');
const firstWord = nameWords[0] ?? '';

const html = `<!DOCTYPE html>
<html lang="es" data-accent="azul"><head><meta charset="utf-8"><style>
${tokens}
@font-face { font-family: 'Poppins'; font-weight: 300; src: url('${font('@fontsource/poppins/files/poppins-latin-300-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Poppins'; font-weight: 500; src: url('${font('@fontsource/poppins/files/poppins-latin-500-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'Poppins'; font-weight: 800; src: url('${font('@fontsource/poppins/files/poppins-latin-800-normal.woff2')}') format('woff2'); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: var(--paper); color: var(--ink); font-family: var(--font-sans); }
.card { position: relative; height: 100%; padding: 72px; display: flex; flex-direction: column; justify-content: space-between; border-bottom: 10px solid var(--accent); }
.wordmark { font-size: 28px; font-weight: 800; letter-spacing: 0.02em; color: var(--ink); }
.wordmark .dot { color: var(--accent-ink); }
h1 { font-size: 84px; font-weight: 300; line-height: 0.92; letter-spacing: -0.035em; color: var(--accent); text-transform: uppercase; }
.titles { margin-top: 28px; font-size: 22px; font-weight: 500; color: var(--text-4); }
.titles span { white-space: nowrap; }
.domain { font-size: 22px; font-weight: 500; color: var(--accent); }
</style></head><body><div class="card">
<div class="wordmark">${escape(firstWord)}<span class="dot">.</span></div>
<div><h1>${nameWords.map(escape).join('<br>')}</h1><p class="titles">${jobTitles.map(titleSpan).join(' · ')}</p></div>
<p class="domain">${escape(domain)}</p>
</div></body></html>`;

const systemChromium = '/usr/bin/chromium';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || (existsSync(systemChromium) ? systemChromium : undefined);
const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = fileURLToPath(new URL('public/social-preview.png', root));
  await page.screenshot({ path: out });
  console.info(`[social-preview] wrote ${out}`);
} finally {
  await browser.close();
}
