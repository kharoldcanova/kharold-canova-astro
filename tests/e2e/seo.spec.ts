// Group 5: per-language metadata (5.1), sitemap, robots.txt and JSON-LD Person (5.2).
// The preview server serves dist/ as built by `npm run build` (see playwright.config.ts).
import { expect, test, type Page } from '@playwright/test';
import config from '../../astro.config.mjs';
import content from '../../src/data/content.json' with { type: 'json' };

const SITE = config.site!.replace(/\/$/, '');
const PAGES = [
  { locale: 'es', path: '/', ogLocale: 'es_PE' },
  { locale: 'en', path: '/en/', ogLocale: 'en_US' },
] as const;
const { profile } = content;
const sameAs = [profile.contact.github, profile.contact.linkedin, profile.contact.medium].filter(Boolean);

const attr = (page: Page, selector: string, name = 'content') => page.locator(selector).getAttribute(name);

for (const { locale, path, ogLocale } of PAGES) {
  test.describe(`${locale} page head`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
    });

    test('has its own title, description and canonical (5.1)', async ({ page }) => {
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page).toHaveTitle(profile.seo.title[locale]);
      expect(await attr(page, 'meta[name="description"]')).toBe(profile.seo.description[locale]);
      expect(await attr(page, 'link[rel="canonical"]', 'href')).toBe(`${SITE}${path}`);
    });

    test('pairs both languages with hreflang (5.1)', async ({ page }) => {
      expect(await attr(page, 'link[rel="alternate"][hreflang="es"]', 'href')).toBe(`${SITE}/`);
      expect(await attr(page, 'link[rel="alternate"][hreflang="en"]', 'href')).toBe(`${SITE}/en/`);
      expect(await attr(page, 'link[rel="alternate"][hreflang="x-default"]', 'href')).toBe(`${SITE}/`);
    });

    test('has Open Graph and a social image that resolves (5.1)', async ({ page, request }) => {
      expect(await attr(page, 'meta[property="og:title"]')).toBe(profile.seo.title[locale]);
      expect(await attr(page, 'meta[property="og:description"]')).toBe(profile.seo.description[locale]);
      expect(await attr(page, 'meta[property="og:url"]')).toBe(`${SITE}${path}`);
      expect(await attr(page, 'meta[property="og:locale"]')).toBe(ogLocale);
      expect(await attr(page, 'meta[name="twitter:card"]')).toBe('summary_large_image');
      const image = await attr(page, 'meta[property="og:image"]');
      expect(image).toBe(`${SITE}/social-preview.png`);
      const response = await request.get(new URL(image!).pathname);
      expect(response.ok()).toBe(true);
      expect(response.headers()['content-type']).toContain('image/png');
    });

    test('has a JSON-LD Person built from profile.yaml (5.2)', async ({ page }) => {
      const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(scripts).toHaveLength(1);
      const person = JSON.parse(scripts[0]!);
      expect(person).toMatchObject({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: profile.name,
        jobTitle: profile.jobTitles,
        email: `mailto:${profile.contact.email}`,
        url: `${SITE}${path}`,
        homeLocation: { name: profile.location[locale] },
      });
      expect(person.sameAs).toEqual(sameAs);
    });
  });
}

test('sitemap.xml lists both pages with their hreflang pairs (5.2)', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  for (const { path } of PAGES) {
    expect(xml).toContain(`<loc>${SITE}${path}</loc>`);
  }
  expect(xml.match(/hreflang="es" href="[^"]+\/"/g)).toHaveLength(2);
  expect(xml.match(/hreflang="en" href="[^"]+\/en\/"/g)).toHaveLength(2);
});

test('robots.txt allows crawling and points to the sitemap (5.2)', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.ok()).toBe(true);
  const text = await response.text();
  expect(text).toContain('Allow: /');
  expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});
