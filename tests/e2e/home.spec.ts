// Group 4 (K): accent (4.2, 4.3), banner (4.4), skills (4.5), projects in a uniform grid (4.6), path + contact (4.7),
// mobile header and footer, responsive (4.8).
import { expect, test, type Page } from '@playwright/test';
import content from '../../src/data/content.json' with { type: 'json' };

const ACCENTS = ['azul', 'naranja', 'verde', 'rojo'];
const projects = content.projects;

/** Boxes of the elements matched by a selector, in page coordinates. */
const boxes = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { left: Math.round(r.left), top: Math.round(r.top + scrollY), right: Math.round(r.right), bottom: Math.round(r.bottom + scrollY) };
    }),
  );

const accentOf = (page: Page) => page.evaluate(() => document.documentElement.getAttribute('data-accent'));
const accentVar = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toLowerCase());

/** Fixes Math.random before the page's head script runs, so the random accent is predictable. */
const fixRandom = (page: Page, value: number) => page.addInitScript((v) => (Math.random = () => v), value);

test.describe('accent (4.2, 4.3)', () => {
  test('every load picks one of the four accents', async ({ page }) => {
    await page.goto('/');
    expect(ACCENTS).toContain(await accentOf(page));
  });

  test('the accent is random: Math.random decides it, before first paint', async ({ page }) => {
    await fixRandom(page, 0.3);
    await page.goto('/');
    expect(await accentOf(page)).toBe('naranja');
    expect(await accentVar(page)).toBe('#f4511e');
    await expect(page.locator('#contacto')).toHaveCSS('background-color', 'rgb(244, 81, 30)');
  });

  test('nothing is stored: an old saved choice is ignored', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('kc-accent', 'verde'));
    await fixRandom(page, 0.99);
    await page.goto('/');
    expect(await accentOf(page)).toBe('rojo');
  });

  test('there is no color picker in the header', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-accent-button]')).toHaveCount(0);
    await expect(page.locator('.site-header')).not.toContainText(/Color de hoy/);
  });

  test('reduced motion removes transitions', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    const duration = await page.locator('#contacto').evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration).toBe('0s');
    await context.close();
  });

  test.describe('with JavaScript disabled', () => {
    test.use({ javaScriptEnabled: false });

    test('is azul and reads complete', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-accent', 'azul');
      await expect(page.locator('h1')).toContainText('KHAROLD');
      await expect(page.locator('.project-card')).toHaveCount(projects.length);
      await expect(page.locator('[data-theme-toggle]')).toBeHidden();
    });
  });

  test('the raw HTML carries the name, every project title and the contact email', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain('KHAROLD');
    expect(html).toContain('CANOVA');
    expect(html).toContain(content.profile.contact.email);
    for (const project of projects) expect(html).toContain(project.title.es);
  });
});

test.describe('banner, skills, projects, path and contact (4.4–4.7)', () => {
  test('banner: name, unstretched portrait, figures, now note, social icons and per-language CV', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('h1').innerText()).toBe('KHAROLD\nCANOVA');
    const portrait = page.locator('.portrait');
    await expect(portrait).toHaveAttribute('alt', content.profile.ui.images.portraitAlt.es);
    const ratio = await portrait.evaluate((img) => img.clientWidth / img.clientHeight);
    expect(ratio).toBeCloseTo(3 / 4, 1);
    await expect(page.locator('.hero-stat .stat-value')).toHaveText(content.profile.hero.stats.map((s) => s.value.es));
    await expect(page.locator('.now-card')).toContainText(content.profile.hero.now!.text.es);
    for (const id of ['linkedin', 'github', 'medium'] as const) {
      const link = page.locator(`.hero-social a[href="${content.profile.contact[id]}"]`);
      await expect(link).toHaveAttribute('aria-label', content.profile.ui.buttons[id].es);
      await expect(link.locator('svg')).toBeVisible();
    }
    await expect(page.locator('.hero-actions a[href$="cv-kharold-canova.pdf"]')).toBeVisible();
    await expect(page.locator('.hero-actions a[href$="cv-kharold-canova.pdf"]')).toContainText(
      content.profile.ui.buttons.downloadCv.es,
    );

    await page.goto('/en/');
    await expect(page.locator('.portrait')).toHaveAttribute('alt', content.profile.ui.images.portraitAlt.en);
    await expect(page.locator('.hero-actions a[href$="cv-kharold-canova-en.pdf"]')).toBeVisible();
  });

  test('skills come from profile data, one chip per tool', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#hago h2')).toHaveText(content.profile.ui.sections.skills.es);
    const items = page.locator('.skill-item');
    await expect(items).toHaveCount(content.profile.skills.length);
    await expect(items.first().locator('.skill-name')).toHaveText(content.profile.skills[0]!.title.es);
    await expect(items.first().locator('.skill-tool')).toHaveText(content.profile.skills[0]!.tools);
    await expect(page.locator('.skill-circle svg')).toHaveCount(content.profile.skills.length);
  });

  test('projects: featured group first, one card per project, on paper and nothing to flip', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#proyectos h2')).toHaveText(content.profile.ui.sections.projects.es);
    // Black and white at rest: no accent band behind the projects.
    await expect(page.locator('#proyectos')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    const cards = page.locator('.project-card');
    await expect(cards).toHaveCount(projects.length);
    await expect(cards.locator('.project-name')).toHaveText(projects.map((p) => p.title.es));
    await expect(page.locator('.featured-group .project-name')).toHaveText(projects.filter((p) => p.featured).map((p) => p.title.es));
    await expect(page.locator('.featured-group .project-evidence')).toHaveCount(projects.filter((p) => p.featured && p.big).length);
    await expect(page.locator('.project-group:not(.featured-group) .project-evidence')).toHaveCount(0);
    await expect(page.locator('.featured-group .project-group-title')).toHaveText(content.profile.ui.sections.featuredProjects.es);
    // No lead card, no back face, no overlay link, no figure: every card is the same plain card.
    for (const gone of ['.is-lead', '.face-back', '.card-inner', '.project-link', '.project-figure', '.mat']) {
      await expect(page.locator(gone)).toHaveCount(0);
    }
    await expect(page.locator('.project-card[tabindex]')).toHaveCount(0);
  });

  test('every project shows its name, roles, description and stack without any interaction', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    for (const [index, project] of projects.entries()) {
      const card = page.locator('.project-card').nth(index);
      await expect(card.locator('.project-name')).toHaveText(project.title.es);
      await expect(card.locator('.project-summary')).toHaveText(project.summary.es);
      await expect(card.locator('.project-summary')).toBeVisible();
      const roles = project.roles.map((role) => content.profile.ui.roleLabels[role as keyof typeof content.profile.ui.roleLabels].es).join(' · ');
      if (roles) await expect(card.locator('.project-roles')).toHaveText(roles);
      const languages = project.stack.filter((item) => /^[A-Z]/.test(item)).slice(0, 4);
      await expect(card.locator('.project-stack li')).toHaveText(languages);
    }
  });

  test('each card has its demo and GitHub buttons, and no button without a real link', async ({ page }) => {
    await page.goto('/');
    const { buttons } = content.profile.ui;
    for (const [index, project] of projects.entries()) {
      const links: Record<string, string | undefined> = project.links;
      const open = links.demo ?? links.site ?? links.caseStudy;
      const expected = [
        ...(open ? [{ href: open, label: links.demo ? buttons.demo.es : buttons.openProject.es }] : []),
        ...(links.repo ? [{ href: links.repo, label: buttons.github.es }] : []),
      ];
      const actions = page.locator('.project-card').nth(index).locator('.project-action');
      await expect(actions).toHaveCount(expected.length);
      for (const [i, action] of expected.entries()) {
        await expect(actions.nth(i)).toHaveAttribute('href', action.href);
        await expect(actions.nth(i)).toBeVisible();
        // The visible label first, then the project name ("GitHub: pandora").
        await expect(actions.nth(i)).toHaveAccessibleName(`${action.label}: ${project.title.es}`);
        const height = await actions.nth(i).evaluate((el) => el.getBoundingClientRect().height);
        expect(height).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test('hover only darkens the border and fills the icon circle with the accent', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await fixRandom(page, 0.1); // azul
    await page.goto('/');
    const card = page.locator('.project-card').nth(1);
    const circle = card.locator('.project-circle');
    const size = () => card.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
    const before = await size();
    await expect(circle).not.toHaveCSS('background-color', 'rgb(31, 79, 216)');
    await card.hover();
    await expect(circle).toHaveCSS('background-color', 'rgb(31, 79, 216)');
    await expect(card).toHaveCSS('border-top-color', 'rgb(10, 10, 10)');
    await expect(card).toHaveCSS('transform', 'none');
    expect(await size()).toEqual(before);
    // The keyboard gets the same: focus on one of its buttons.
    await page.mouse.move(0, 0);
    await expect(circle).not.toHaveCSS('background-color', 'rgb(31, 79, 216)');
    await card.locator('.project-action').first().focus();
    await expect(circle).toHaveCSS('background-color', 'rgb(31, 79, 216)');
  });

  for (const [width, columns] of [[1440, 3], [1000, 3], [768, 2], [390, 1]] as const) {
    test(`projects sit in ${columns} column(s) at ${width}px, with no overlaps`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const cards = await boxes(page, '.project-card');
      expect(cards).toHaveLength(projects.length);
      expect(new Set(cards.map((c) => c.left)).size).toBe(columns);
      for (const [i, a] of cards.entries()) {
        for (const b of cards.slice(i + 1)) {
          const overlap = a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
          expect(overlap, `cards ${JSON.stringify(a)} and ${JSON.stringify(b)} overlap`).toBe(false);
        }
      }
      // From two columns on, every card is the same size.
      if (columns > 1) {
        for (const group of await page.locator('.project-grid').all()) {
          const sizes = await group.locator('.project-card').evaluateAll((els: HTMLElement[]) => els.map((el) => `${el.offsetWidth}x${el.offsetHeight}`));
          expect(new Set(sizes).size, sizes.join(', ')).toBe(1);
        }
      }
    });
  }

  test('mi camino: illustration at natural ratio and the year rows', async ({ page }) => {
    await page.goto('/en/');
    const art = page.locator('.path-art');
    await expect(art).toHaveAttribute('alt', content.profile.ui.images.pathAlt.en);
    const ratio = await art.evaluate((img) => img.clientWidth / img.clientHeight);
    expect(ratio).toBeCloseTo(3 / 4, 1);
    const rows = page.locator('.path-row');
    await expect(rows).toHaveCount(content.profile.path.length);
    await expect(rows.last().locator('.path-year')).toHaveText(content.profile.path.at(-1)!.year.en);
  });

  test('contact is a section in the menu, with every channel', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main #contacto h2')).toHaveText(content.profile.ui.sections.contactTitle.es);
    await expect(page.locator('header nav a[href="#contacto"]')).toHaveText(content.profile.ui.nav.contact.es);
    await expect(page.locator('footer a[href="#contacto"]')).toBeVisible();
    const channels = page.locator('#contacto .channel-value');
    await expect(channels).toHaveCount(4);
    for (const id of ['linkedin', 'github', 'medium'] as const) {
      await expect(page.locator(`#contacto a[href="${content.profile.contact[id]}"]`)).toBeVisible();
    }
    await expect(channels.first()).toHaveText(content.profile.contact.email);
  });

  test('contact mailto decodes per language and the footer has no phone', async ({ page }) => {
    await page.goto('/');
    const hrefEs = await page.locator('.btn-mail').getAttribute('href');
    const urlEs = new URL(hrefEs!);
    expect(urlEs.searchParams.get('subject')).toBe(content.profile.contact.mail.subject.es);
    expect(urlEs.searchParams.get('body')).toBe(content.profile.contact.mail.body.es);

    await page.goto('/en/');
    const hrefEn = await page.locator('.btn-mail').getAttribute('href');
    const urlEn = new URL(hrefEn!);
    expect(urlEn.searchParams.get('subject')).toBe(content.profile.contact.mail.subject.en);
    expect(urlEn.searchParams.get('body')).toBe(content.profile.contact.mail.body.en);

    const footerText = await page.locator('footer').innerText();
    expect(footerText).toContain(content.profile.contact.email);
    expect(footerText).not.toMatch(/Piura|Per[uú]|Lima/);
    for (const href of [content.profile.contact.linkedin, content.profile.contact.medium, content.profile.contact.github]) {
      await expect(page.locator(`footer a[href="${href}"]`)).toBeVisible();
    }
    expect(footerText).not.toMatch(/\+?\d[\d ]{7,}\d/);
    await expect(page.locator('footer .social-pill svg')).toHaveCount(3);
    await expect(page.locator('footer a.back-top')).toHaveAttribute('href', '#top');
  });

  test('no lens buttons or ask panel from the previous design', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-lens-button]')).toHaveCount(0);
    await expect(page.locator('#ask-panel')).toHaveCount(0);
  });

  test('the language switch has an icon and keeps the section', async ({ page }) => {
    await page.goto('/#proyectos');
    await expect(page.locator('[data-lang-switch] svg')).toBeVisible();
    await expect(page.locator('[data-lang-switch]')).toContainText(content.profile.ui.language.label.es);
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(/\/en\/#proyectos$/);
  });
});

test.describe('dark mode', () => {
  const paper = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

  test('follows the system, and the button overrides and remembers the choice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    const toggle = page.locator('[data-theme-toggle]');
    expect(await paper(page)).toBe('rgb(0, 0, 0)');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(await paper(page)).toBe('rgb(255, 255, 255)');
    await page.reload();
    expect(await paper(page)).toBe('rgb(255, 255, 255)');
  });

  test('keeps the same accent as the light theme', async ({ page }) => {
    await fixRandom(page, 0);
    const colors = [];
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.goto('/');
      colors.push(
        await page.evaluate(() => [
          getComputedStyle(document.querySelector('h1')!).color,
          getComputedStyle(document.querySelector('.path-year')!).color,
          getComputedStyle(document.querySelector('.wordmark-dot')!).color,
        ]),
      );
    }
    expect(colors[0]).toEqual(['rgb(31, 79, 216)', 'rgb(31, 79, 216)', 'rgb(31, 79, 216)']);
    expect(colors[1]).toEqual(colors[0]);
  });

  test.describe('with JavaScript disabled', () => {
    test.use({ javaScriptEnabled: false, colorScheme: 'dark' });

    test('still follows the system preference', async ({ page }) => {
      await page.goto('/');
      expect(await paper(page)).toBe('rgb(0, 0, 0)');
    });
  });
});

test.describe('mobile header and footer', () => {
  /** Distinct rows (rounded tops) that a set of elements sits on. */
  const rows = async (page: Page, selector: string) => new Set((await boxes(page, selector)).map((b) => b.top)).size;

  for (const width of [360, 390, 760]) {
    test(`header at ${width}px: two rows, the four links on one line`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of ['/', '/en/']) {
        await page.goto(path);
        const [mark] = await boxes(page, '.wordmark');
        const [tools] = await boxes(page, '.tools');
        expect(Math.abs(mark!.top + (mark!.bottom - mark!.top) / 2 - (tools!.top + (tools!.bottom - tools!.top) / 2))).toBeLessThan(4);
        expect(await rows(page, '.nav-link'), `${path} at ${width}px`).toBe(1);
      }
    });
  }

  test('header at 320px: tools beside the wordmark, links 2 × 2', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    const [mark] = await boxes(page, '.wordmark');
    const [tools] = await boxes(page, '.tools');
    expect(tools!.top).toBeLessThan(mark!.bottom);
    expect(await rows(page, '.nav-link')).toBe(2);
    expect(new Set((await boxes(page, '.nav-link')).map((b) => b.left)).size).toBe(2);
  });

  for (const width of [320, 390]) {
    test(`footer at ${width}px: sections and social links side by side, pills of one width`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const path of ['/', '/en/']) {
        await page.goto(path);
        const [sections, social] = await boxes(page, '.closure-col');
        expect(sections!.top).toBe(social!.top);
        expect(sections!.right).toBeLessThanOrEqual(social!.left);
        const pills = await boxes(page, '.social-pill');
        expect(new Set(pills.map((p) => p.right - p.left)).size).toBe(1);
        expect(await rows(page, '.social-pill')).toBe(3);
        // Every footer link stays on one line.
        for (const link of await boxes(page, '.closure-nav a')) expect(link.bottom - link.top).toBeLessThanOrEqual(44);
        // © and "back to top" share one line (centered: they have different heights).
        const [copyright, backTop] = (await boxes(page, '.closure-bottom > *')).map((b) => (b.top + b.bottom) / 2);
        expect(Math.abs(copyright! - backTop!)).toBeLessThan(4);
      }
    });
  }
});

test.describe('responsive pass (4.8)', () => {
  for (const width of [320, 390, 768, 1200, 1440]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/', '/en/']) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
      await testInfo.attach(`${width}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
    });
  }
});
