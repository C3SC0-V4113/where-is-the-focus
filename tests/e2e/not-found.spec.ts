import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ ignoreHTTPSErrors: true });

const cases = [
  {
    path: '/x',
    status: 404,
    locale: 'es',
    heading: 'Página no encontrada',
    home: 'Ir al inicio',
    href: '/',
    skip: 'Saltar al contenido',
  },
  {
    path: '/en/x',
    status: 404,
    locale: 'en',
    heading: 'Page not found',
    home: 'Go to the homepage',
    href: '/en/',
    skip: 'Skip to content',
  },
] as const;

for (const entry of cases) {
  test(`${entry.path} offers an accessible way home`, async ({ page }) => {
    const response = await page.goto(`https://127.0.0.1:8787${entry.path}`);
    expect(response?.status()).toBe(entry.status);
    await expect(page.locator('html')).toHaveAttribute('lang', entry.locale);
    const heading = page.getByRole('heading', { level: 1, name: entry.heading });
    await expect(heading).toBeVisible();
    await expect(heading).toHaveAttribute('data-slot', 'section-title');
    await expect(page.locator('[data-slot=section-header] h1')).toHaveCount(1);
    await expect(page).toHaveTitle(entry.heading);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: entry.home })).toHaveAttribute('href', entry.href);
    await expect(page.locator('nav a[hreflang][aria-current]')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: entry.skip })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#content')).toBeFocused();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
