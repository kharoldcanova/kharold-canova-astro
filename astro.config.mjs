// @ts-check
import { defineConfig } from 'astro/config';

// Served from the domain root of kharoldcanova.github.io (see AGENTS.md, "Despliegue").
// Do not change `site` or `base` without checking that deployment target.
export default defineConfig({
  site: 'https://kharoldcanova.github.io',
  base: '/',
  trailingSlash: 'ignore',
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
