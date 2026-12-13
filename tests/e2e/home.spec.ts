// Group 4: layout, lens switcher, tiles, sections, "Pregúntame" and responsive pass.
import { expect, test, type Page } from '@playwright/test';
import content from '../../src/data/content.json' with { type: 'json' };

const lens = (id: string) => content.profile.lenses.find((l) => l.id === id)!;
const DARK_BG = 'rgb(10, 14, 26)';
const LIGHT_BG = 'rgb(247, 248, 250)';

async function bodyBackground(page: Page) {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

test.describe('theme (4.1)', () => {
  test('first visit is light even on a dark system', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark' });
    const page = await context.newPage();
    await page.goto('/');
    expect(await bodyBackground(page)).toBe(LIGHT_BG);
    await context.close();
  });

  test('dark persists after reload and applies before the body is parsed', async ({ page }, testInfo) => {
    await page.goto('/');
    const toggle = page.locator('[data-theme-toggle]');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    // Record the theme at the moment <body> appears, i.e. before first paint.
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (document.body) {
          (window as unknown as { themeAtBody: string | null }).themeAtBody = document.documentElement.getAttribute('data-theme');
          observer.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.reload();
    expect(await page.evaluate(() => (window as unknown as { themeAtBody: string | null }).themeAtBody)).toBe('dark');
    expect(await bodyBackground(page)).toBe(DARK_BG);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await testInfo.attach('dark-after-reload', { body: await page.screenshot(), contentType: 'image/png' });
  });

  test('without storage the page is light and the toggle still works', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await page.goto('/');
    expect(await bodyBackground(page)).toBe(LIGHT_BG);
    await page.locator('[data-theme-toggle]').click();
    expect(await bodyBackground(page)).toBe(DARK_BG);
  });
});

test.describe('hero and lenses (4.2, 4.3)', () => {
  test('the raw HTML carries the "all" lens heading', async ({ request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain(lens('all').headline.es);
    const en = await (await request.get('/en/')).text();
    expect(en).toContain(lens('all').headline.en);
  });

  test.describe('with JavaScript disabled', () => {
    test.use({ javaScriptEnabled: false });

    test('shows the "all" lens, every tile at full emphasis and no lens buttons', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('h1')).toHaveText(lens('all').headline.es);
      await expect(page.locator('[data-lens-button]').first()).toBeHidden();
      await expect(page.locator('[data-theme-toggle]')).toBeHidden();
      await expect(page.locator('.tile')).toHaveCount(content.projects.length);
      await expect(page.locator('main')).toHaveAttribute('data-lens', 'all');
    });
  });

  test('choosing DevOps changes the copy and mutes a mobile-only tile that stays focusable', async ({ page }) => {
    await page.goto('/');
    const devops = page.locator('[data-lens-button="devops"]');
    await devops.click();
    await expect(devops).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-lens-button="all"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('h1')).toHaveText(lens('devops').headline.es);
    await expect(page.locator('[data-lens-sub]')).toHaveText(lens('devops').sub.es);
    await expect(page.locator('[data-lens-stat] .stat-value').first()).toHaveText(lens('devops').stats[0]!.value.es);
    await expect(page.locator('[data-lens-stack] li')).toHaveCount(lens('devops').stack.length);

    const mobileOnly = page.locator('a.tile[data-lenses="mobile"]').first();
    const devopsTile = page.locator('.tile[data-lenses~="devops"]').first();
    const background = (el: Element) => getComputedStyle(el).backgroundColor;
    expect(await mobileOnly.evaluate(background)).toBe('rgba(0, 0, 0, 0)');
    expect(await devopsTile.evaluate(background)).not.toBe('rgba(0, 0, 0, 0)');
    await mobileOnly.focus();
    await expect(mobileOnly).toBeFocused();
    await expect(mobileOnly).toHaveAttribute('href', /^https:\/\//);
  });
});

test.describe('tiles and sections (4.4, 4.5)', () => {
  test('projects are an editorial index: heading, figure and filled row, no chips', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#work-title')).toHaveText(content.profile.ui.sections.work.es);
    await expect(page.locator('#work .chip')).toHaveCount(0);
    await expect(page.locator('#work .figure')).toHaveCount(content.projects.filter((p) => 'big' in p).length);
    const firstFeatured = content.projects.find((p) => p.featured);
    await expect(page.locator('#work .tile--filled')).toHaveCount(1);
    await expect(page.locator('#work .tile--filled .title')).toHaveText(firstFeatured!.title.es);
    await expect(page.locator('#work a.tile svg.arrow')).toHaveCount(
      content.projects.filter((p) => Object.values(p.links).some((v) => typeof v === 'string' && v.length > 0)).length,
    );
  });

  test('a project without a big figure has no empty figure slot', async ({ page }) => {
    await page.goto('/');
    const withoutBig = content.projects.find((p) => !('big' in p));
    expect(withoutBig).toBeDefined();
    const tile = page.locator('.tile', { hasText: withoutBig!.title.es });
    await expect(tile.locator('.figure')).toHaveCount(0);
    await expect(tile).toContainText(withoutBig!.summary.es);
  });

  test('renders experience and contact, and hides an empty "now learning"', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('#experience h2').first()).toHaveText(content.profile.ui.sections.experience.en);
    await expect(page.locator('#contact')).toContainText(content.profile.contact.email);
    await expect(page.locator('#learning')).toHaveCount(content.profile.nowLearning.length ? 1 : 0);
  });

  test('experience reads like a CV and certifications stand out as cards', async ({ page }) => {
    await page.goto('/');
    const job = page.locator('.job').first();
    await expect(job.locator('.role')).toHaveText(content.profile.experience[0]!.role.es);
    await expect(job.locator('.company')).toContainText(content.profile.experience[0]!.company);
    await expect(job.locator('.period')).toContainText('2023');
    await expect(job.locator('.highlights li').first()).toContainText('mm2');

    const certs = page.locator('.cert');
    await expect(certs).toHaveCount(content.profile.certifications.length);
    await expect(certs.first().locator('.issuer')).toContainText(content.profile.certifications[0]!.issuer);
    await expect(certs.first().locator('.year')).toHaveText(String(content.profile.certifications[0]!.year));
    await expect(certs.first().locator('svg')).toHaveCount(1);
    await expect(page.getByRole('heading', { name: content.profile.ui.sections.certifications.es })).toBeVisible();
  });

  test('contact channels carry icons, not plain text', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('#contact .email svg')).toHaveCount(1);
    await expect(page.locator('#contact .channel svg')).toHaveCount(3);
    await expect(page.locator('#contact .channel').first()).toContainText('LinkedIn');
    await expect(page.locator('#contact .line svg')).toHaveCount(1);
  });
});

test.describe('"Pregúntame" (4.6)', () => {
  test('opens, closes with Escape and returns focus to the button', async ({ page }) => {
    await page.goto('/');
    const trigger = page.locator('button[popovertarget="ask-panel"]:not([popovertargetaction])');
    const panel = page.locator('#ask-panel');
    await expect(panel).toBeHidden();
    await trigger.click();
    await expect(panel).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(panel.locator('a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('a suggested question closes the panel and goes to its section', async ({ page }) => {
    await page.goto('/');
    await page.locator('button[popovertarget="ask-panel"]:not([popovertargetaction])').click();
    await page.locator('#ask-panel a[href="#contact"]').click();
    await expect(page.locator('#ask-panel')).toBeHidden();
    await expect(page).toHaveURL(/#contact$/);
  });

  test('the language switch keeps the section', async ({ page }) => {
    await page.goto('/#experience');
    await page.locator('[data-lang-switch]').click();
    await expect(page).toHaveURL(/\/en\/#experience$/);
  });
});

test.describe('responsive pass (4.7)', () => {
  for (const width of [320, 390, 768, 920, 1200, 1440]) {
    for (const theme of ['light', 'dark'] as const) {
      test(`no horizontal overflow at ${width}px, ${theme}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 900 });
        if (theme === 'dark') await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
        for (const path of ['/', '/en/']) {
          await page.goto(path);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
        }
        await testInfo.attach(`${width}-${theme}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
      });
    }
  }
});
