// Group 4 (K): accent (4.2, 4.3), banner (4.4), skills (4.5), projects (4.6), path + contact (4.7), responsive (4.8).
import { expect, test, type Page } from '@playwright/test';
import content from '../../src/data/content.json' with { type: 'json' };

const ACCENTS = ['azul', 'naranja', 'verde', 'rojo'];
const featured = content.projects.filter((p) => p.featured);
const rest = content.projects.filter((p) => !p.featured);

const accentOf = (page: Page) => page.evaluate(() => document.documentElement.getAttribute('data-accent'));
const accentVar = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toLowerCase());

test.describe('accent (4.2, 4.3)', () => {
  test('first visit picks one of the four accents', async ({ page }) => {
    await page.goto('/');
    expect(ACCENTS).toContain(await accentOf(page));
  });

  test('choosing naranja applies it, persists it and moves aria-pressed', async ({ page }) => {
    await page.goto('/');
    const naranja = page.locator('[data-accent-button="naranja"]');
    await naranja.click();
    await expect(naranja).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-accent-button="azul"]')).toHaveAttribute('aria-pressed', 'false');
    expect(await accentOf(page)).toBe('naranja');
    expect(await accentVar(page)).toBe('#f4511e');
    await expect(page.locator('#proyectos')).toHaveCSS('background-color', 'rgb(244, 81, 30)');
    expect(await page.evaluate(() => localStorage.getItem('kc-accent'))).toBe('naranja');

    await page.reload();
    expect(await accentOf(page)).toBe('naranja');
    await expect(naranja).toHaveAttribute('aria-pressed', 'true');
  });

  test('a stored choice is applied before the body is parsed', async ({ browser }) => {
    const context = await browser.newContext();
    await context.addInitScript(() => localStorage.setItem('kc-accent', 'verde'));
    const page = await context.newPage();
    await page.goto('/');
    expect(await accentOf(page)).toBe('verde');
    await context.close();
  });

  test('without storage the page still gets an accent and swatches still switch it', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await page.goto('/');
    expect(ACCENTS).toContain(await accentOf(page));
    await page.locator('[data-accent-button="verde"]').click();
    expect(await accentOf(page)).toBe('verde');
  });

  test('reduced motion removes the accent transition', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await page.locator('[data-accent-button="naranja"]').click();
    const duration = await page.locator('#proyectos').evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration).toBe('0s');
    await context.close();
  });

  test.describe('with JavaScript disabled', () => {
    test.use({ javaScriptEnabled: false });

    test('is azul, shows no swatches and reads complete', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-accent', 'azul');
      await expect(page.locator('[data-accent-button="azul"]')).toBeHidden();
      await expect(page.locator('h1')).toContainText('KHAROLD');
      await expect(page.locator('.project-card')).toHaveCount(featured.length);
      await expect(page.locator('.also-pill')).toHaveCount(rest.length);
    });
  });

  test('the raw HTML carries the name, every project title and the contact email', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain('KHAROLD');
    expect(html).toContain('CANOVA');
    expect(html).toContain(content.profile.contact.email);
    for (const project of featured) expect(html).toContain(project.title.es);
  });
});

test.describe('banner, skills, projects, path and contact (4.4–4.7)', () => {
  test('banner: name, unstretched portrait, stat card and per-language CV', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('h1').innerText()).toBe('KHAROLD\nCANOVA');
    const portrait = page.locator('.portrait');
    await expect(portrait).toHaveAttribute('alt', content.profile.ui.images.portraitAlt.es);
    const ratio = await portrait.evaluate((img) => img.clientWidth / img.clientHeight);
    expect(ratio).toBeCloseTo(0.5, 1);
    await expect(page.locator('.stat-card .stat-value')).toHaveText(content.profile.hero.stat.value.es);
    await expect(page.locator('.hero-actions a[href$="cv-kharold-canova.pdf"]')).toBeVisible();
    await expect(page.locator('.hero-actions a[href$="cv-kharold-canova.pdf"]')).toContainText(
      content.profile.ui.buttons.downloadCv.es,
    );

    await page.goto('/en/');
    await expect(page.locator('.portrait')).toHaveAttribute('alt', content.profile.ui.images.portraitAlt.en);
    await expect(page.locator('.hero-actions a[href$="cv-kharold-canova-en.pdf"]')).toBeVisible();
  });

  test('skills come from profile data, four icon circles on ink', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#hago h2')).toHaveText(content.profile.ui.sections.skills.es);
    const items = page.locator('.skill-item');
    await expect(items).toHaveCount(content.profile.skills.length);
    await expect(items.first().locator('.skill-name')).toHaveText(content.profile.skills[0]!.title.es);
    await expect(items.first().locator('.skill-tools')).toHaveText(content.profile.skills[0]!.tools);
    await expect(page.locator('.skill-circle svg')).toHaveCount(content.profile.skills.length);
  });

  test('projects: three featured cards with figures, the rest as pills, no dead buttons', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#proyectos h2')).toHaveText(content.profile.ui.sections.projects.es);
    const cards = page.locator('.project-card');
    await expect(cards).toHaveCount(featured.length);
    await expect(cards.nth(0).locator('.project-name')).toHaveText(featured[0]!.title.es);
    await expect(cards.nth(1).locator('.project-name')).toHaveText(featured[1]!.title.es);
    await expect(cards.nth(1).locator('.project-roles')).toHaveText('IA · Mobile');
    await expect(page.locator('.project-figure')).toHaveCount(featured.filter((p) => 'big' in p).length);
    // mm2 has no real href in the data: no button. LAIN links to its repo.
    await expect(cards.nth(0).locator('.btn-project')).toHaveCount(0);
    await expect(cards.nth(1).locator('.btn-project')).toHaveAttribute(
      'href',
      featured[1]!.links.repo as string,
    );
    const pills = page.locator('.also-pill');
    await expect(pills).toHaveCount(rest.length);
    await expect(pills.first()).toContainText(rest[0]!.title.es);
  });

  test('mi camino: wide image at natural ratio and the year rows', async ({ page }) => {
    await page.goto('/en/');
    const wide = page.locator('.wide-image');
    await expect(wide).toHaveAttribute('alt', content.profile.ui.images.wideAlt.en);
    const ratio = await wide.evaluate((img) => img.clientWidth / img.clientHeight);
    expect(ratio).toBeCloseTo(4 / 3, 1);
    const rows = page.locator('.path-row');
    await expect(rows).toHaveCount(content.profile.path.length);
    await expect(rows.last().locator('.path-year')).toHaveText(content.profile.path.at(-1)!.year.en);
  });

  test('contact band mailto decodes per language and the footer has no phone', async ({ page }) => {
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
    expect(footerText).toContain(content.profile.contact.location.en);
    expect(footerText).not.toMatch(/\+?\d[\d ]{7,}\d/);
  });

  test('no theme toggle, lens buttons or ask panel from the previous design', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-theme-toggle]')).toHaveCount(0);
    await expect(page.locator('[data-lens-button]')).toHaveCount(0);
    await expect(page.locator('#ask-panel')).toHaveCount(0);
  });

  test('the language switch keeps the section', async ({ page }) => {
    await page.goto('/#proyectos');
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(/\/en\/#proyectos$/);
  });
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
