import { expect, test } from '@playwright/test';

import { expectCsp } from './csp-contract';

test.use({ baseURL: 'https://127.0.0.1:8787', ignoreHTTPSErrors: true });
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
      const response = await page.goto(path);
      expect(response).not.toBeNull();
      await expectCsp(response!, page);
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
      const focusStatus = page.locator('#lab-fv [aria-live]');
      const initialFocusStatus = await focusStatus.textContent();
      await page.locator('#lab-fv button').first().focus();
      await expect(focusStatus).not.toHaveText(initialFocusStatus ?? '');
      const slider = page.locator('#lab-ring').getByRole('slider').first();
      const sliderValue = await slider.getAttribute('aria-valuenow');
      await slider.focus();
      await page.keyboard.press('ArrowRight');
      await expect(slider).not.toHaveAttribute('aria-valuenow', sliderValue ?? '');
      for (const id of ['lab-scroll-padding', 'lab-forced-colors']) {
        const control = page.locator(`#${id} [role="switch"]`);
        const initial = await control.getAttribute('aria-checked');
        await control.click();
        await expect(control).not.toHaveAttribute('aria-checked', initial ?? '');
      }
      await page.locator('#lab-modal [aria-haspopup="dialog"]').first().click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
      const tab = page.locator('#lab-tabs [role="tab"]').nth(1);
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      const checkbox = page.locator('#lab-checklist [role="checkbox"]').first();
      const initialCheck = await checkbox.getAttribute('aria-checked');
      await checkbox.click();
      await expect(checkbox).not.toHaveAttribute('aria-checked', initialCheck ?? '');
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
      await expect(blocks).toHaveCount(13);
      await blocks.first().getByRole('tab').last().click();
      for (let i = 0; i < count; i++) {
        const block = blocks.nth(i);
        await block.scrollIntoViewIfNeeded();
        const tabs = block.getByRole('tab');
        await expect(tabs).toHaveCount(2);
        await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
        await expect(block.getByRole('tabpanel').locator('.text-code-hi').first()).toBeVisible();
      }
      await expect(
        page.locator('[data-testid="code-example-content"]:visible .text-code-hi').first()
      ).toBeVisible();
      const install = page.locator('#skills [data-testid="install-block"]');
      await install.scrollIntoViewIfNeeded();
      await expect(page.locator('#skills astro-island[ssr]')).toHaveCount(0);
      const claudeTab = install.getByRole('tab').last();
      await claudeTab.click();
      await expect(claudeTab).toHaveAttribute('aria-selected', 'true');
      await expect(install.getByRole('tabpanel').getByTestId('install-command')).toHaveCount(2);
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
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expectCsp(response!, page);
    await expect(page.locator('html')).toHaveAttribute(
      'lang',
      path.startsWith('/en/') ? 'en' : 'es'
    );
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: path.startsWith('/en/') ? 'Page not found' : 'Página no encontrada',
      })
    ).toBeVisible();
    await expect(page.locator('header astro-island[ssr]')).toHaveCount(0);
    await expect(page.locator('header [data-slot="toggle-group-item"]')).toHaveCount(2);
    expect(
      await page.evaluate(
        () => (window as unknown as Window & { cspViolations: string[] }).cspViolations
      )
    ).toEqual([]);
  }
  expect(errors).toEqual([]);
});
