import { expect, test } from '@playwright/test';

test.use({ baseURL: 'https://127.0.0.1:8787' });
// This test visits every island and code block in both locales and themes.
test.setTimeout(90_000);

for (const path of ['/', '/en/']) {
  for (const theme of ['light', 'dark']) {
    test(`CSP allows interactions at ${path} in ${theme} theme`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await page.addInitScript((initialTheme) => {
        localStorage.setItem('foco-theme', initialTheme);
        const state = window as unknown as Window & {
          cspViolations: string[];
          firstTheme: Promise<boolean>;
        };
        state.cspViolations = [];
        document.addEventListener('securitypolicyviolation', (event) => {
          state.cspViolations.push(
            `${event.effectiveDirective}: ${event.blockedURI} ${event.sample}`
          );
        });
        state.firstTheme = new Promise((resolve) => {
          requestAnimationFrame(() => resolve(document.documentElement.classList.contains('dark')));
        });
      }, theme);
      await page.goto(path);
      expect(
        await page.evaluate(
          () => (window as unknown as Window & { firstTheme: Promise<boolean> }).firstTheme
        )
      ).toBe(theme === 'dark');
      expect(
        await page.evaluate(async () => {
          for (const font of [
            '400 16px "Archivo Variable"',
            '400 16px "Literata Variable"',
            'italic 400 16px "Literata Variable"',
            '400 16px "Geist Variable"',
            '400 16px "Geist Mono Variable"',
          ]) {
            const faces = await document.fonts.load(font);
            if (!faces.length || !document.fonts.check(font)) return false;
          }
          return true;
        })
      ).toBe(true);
      await page
        .locator('header [data-slot="toggle-group-item"]')
        .nth(theme === 'dark' ? 0 : 1)
        .click();
      await expect
        .poll(() => page.locator('html').evaluate((element) => element.classList.contains('dark')))
        .toBe(theme !== 'dark');
      for (const id of [
        'lab-fv',
        'lab-ring',
        'lab-scroll-padding',
        'lab-forced-colors',
        'lab-modal',
        'lab-tabs',
        'lab-checklist',
      ]) {
        const lab = page.locator(`#${id}`);
        await lab.scrollIntoViewIfNeeded();
        await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
      }
      await page.locator('#lab-fv button').first().focus();
      const slider = page.locator('#lab-ring').getByRole('slider').first();
      const sliderValue = await slider.getAttribute('aria-valuenow');
      await slider.focus();
      await page.keyboard.press('ArrowRight');
      await expect(slider).not.toHaveAttribute('aria-valuenow', sliderValue ?? '');
      await page.locator('#lab-scroll-padding [role="switch"]').click();
      await page.locator('#lab-forced-colors [role="switch"]').click();
      await page.locator('#lab-modal [aria-haspopup="dialog"]').first().click();
      await page.keyboard.press('Escape');
      await page.locator('#lab-tabs [role="tab"]').nth(1).click();
      await page.locator('#lab-checklist [role="checkbox"]').first().click();
      const faq = page.locator('#questions [data-slot="accordion-trigger"]').first();
      await faq.scrollIntoViewIfNeeded();
      await expect(page.locator('#questions astro-island[ssr]')).toHaveCount(0);
      await faq.click();
      await expect(faq).toHaveAttribute('aria-expanded', 'true');
      const cards = page.locator('[data-slot="pattern-card"]');
      await expect(cards).toHaveCount(6);
      for (let i = 0; i < 6; i++) {
        const card = cards.nth(i);
        const trigger = card.locator('[data-pattern-code-trigger]');
        await trigger.scrollIntoViewIfNeeded();
        await expect(trigger.locator('xpath=ancestor::astro-island')).not.toHaveAttribute('ssr');
        await trigger.click();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      }
      const blocks = page.locator('[data-testid="code-example-block"]');
      const count = await blocks.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        const block = blocks.nth(i);
        await block.scrollIntoViewIfNeeded();
        const tabs = block.getByRole('tab');
        await expect(tabs).toHaveCount(2);
        await tabs.last().click();
      }
      await expect(
        page.locator('[data-testid="code-example-content"]:visible .text-code-hi').first()
      ).toBeVisible();
      await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
      expect(
        await page.evaluate(
          () => (window as unknown as Window & { cspViolations: string[] }).cspViolations
        )
      ).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

test('404 pages have no CSP violations', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('404')) errors.push(message.text());
  });
  await page.addInitScript(() => {
    const state = window as unknown as Window & { cspViolations: string[] };
    state.cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) =>
      state.cspViolations.push(event.effectiveDirective)
    );
  });
  for (const path of ['/missing', '/en/missing']) {
    expect((await page.goto(path))?.status()).toBe(404);
    expect(
      await page.evaluate(
        () => (window as unknown as Window & { cspViolations: string[] }).cspViolations
      )
    ).toEqual([]);
  }
  expect(errors).toEqual([]);
});
