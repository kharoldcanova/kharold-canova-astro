// sitemap.xml with both language pages and their hreflang pairs (task 5.2).
import type { APIRoute } from 'astro';
import { LOCALES, localePath } from '../lib/content';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://kharoldcanova.github.io');
  const alternates = LOCALES.map(
    (locale) => `    <xhtml:link rel="alternate" hreflang="${locale}" href="${new URL(localePath(locale), base).href}"/>`,
  ).join('\n');
  const urls = LOCALES.map(
    (locale) => `  <url>\n    <loc>${new URL(localePath(locale), base).href}</loc>\n${alternates}\n  </url>`,
  ).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
