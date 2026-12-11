import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const cases = [
  {
    path: '/missing-page/',
    status: 404,
    locale: 'es',
    heading: 'Página no encontrada',
    home: 'Ir al inicio',
    href: '/',
    skip: 'Saltar al contenido',
  },
  {
    path: '/en/404/',
    status: 200,
    locale: 'en',
    heading: 'Page not found',
    home: 'Go to the homepage',
    href: '/en/',
    skip: 'Skip to content',
  },
] as const;

for (const entry of cases) {
  test(`${entry.path} offers an accessible way home`, async ({ page }) => {
    const response = await page.goto(entry.path);
    expect(response?.status()).toBe(entry.status);
    await expect(page.locator('html')).toHaveAttribute('lang', entry.locale);
    await expect(page.getByRole('heading', { level: 1, name: entry.heading })).toBeVisible();
    await expect(page).toHaveTitle(entry.heading);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: entry.home })).toHaveAttribute('href', entry.href);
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

test('static preview returns 404 for unknown English paths', async ({ page }) => {
  const response = await page.goto('/en/missing-page/');
  expect(response?.status()).toBe(404);
  // Astro preview serves the root fallback; a per-directory host fallback needs en/404.html.
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeVisible();
});
