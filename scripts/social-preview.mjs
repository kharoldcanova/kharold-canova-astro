// Renders public/social-preview.png (1200x630, DESIGN.md 3.8) from content.json and tokens.css with Playwright.
// Run it by hand after changing the name or the job titles: npm run social-preview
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

const { name, monogram, jobTitles } = content.profile;
const domain = new URL(config.site ?? '').host;

const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><style>
${tokens}
@font-face { font-family: 'Inter Variable'; font-weight: 100 900; src: url('${font('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')}') format('woff2'); }
@font-face { font-family: 'JetBrains Mono'; font-weight: 500; src: url('${font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2')}') format('woff2'); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: var(--bg-base); color: var(--text-primary); font-family: var(--font-sans); }
.card { position: relative; height: 100%; padding: 72px; display: flex; flex-direction: column; justify-content: space-between; border-bottom: 10px solid var(--primary); }
.mono { font-family: var(--font-mono); font-weight: 500; }
.monogram { width: 72px; height: 72px; display: grid; place-items: center; border-radius: var(--radius-sm); background: var(--primary); color: var(--on-primary); font-size: 30px; }
h1 { font-size: 84px; font-weight: 700; line-height: 1.04; letter-spacing: -0.035em; }
.titles { margin-top: 24px; font-size: 22px; color: var(--text-secondary); }
.titles span { white-space: nowrap; }
.domain { font-size: 22px; color: var(--primary); }
</style></head><body><div class="card">
<div class="monogram mono">${escape(monogram)}</div>
<div><h1>${escape(name)}</h1><p class="titles mono">${jobTitles.map(titleSpan).join(' · ')}</p></div>
<p class="domain mono">${escape(domain)}</p>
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
