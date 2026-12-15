import { expect, test } from '@playwright/test';

for (const locale of [
  { path: '/', switchLabel: 'Aplicar scroll-padding', partial: 'queda tapado en parte' },
  { path: '/en/', switchLabel: 'Apply scroll-padding', partial: 'is partly covered' },
]) {
  test(`${locale.path} scroll-padding still reveals the last product at 320px with 200% text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addInitScript(() =>
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.fontSize = '200%';
      })
    );
    await page.goto(locale.path);
    const lab = page.locator('#lab-scroll-padding');
    await lab.scrollIntoViewIfNeeded();
    await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
    await lab.getByRole('switch', { name: locale.switchLabel }).click();
    const shop = lab.locator('#shop-products').locator('xpath=..');
    const banner = shop.locator('xpath=./div').last();
    const bannerHeight = await banner.evaluate((element) => element.getBoundingClientRect().height);
    // At this size the banner alone is taller than 100% of the old fixed padding, so it must be measured.
    await expect
      .poll(() =>
        shop.evaluate((element) => parseFloat(getComputedStyle(element).scrollPaddingBottom))
      )
      .toBeCloseTo(bannerHeight + 8, 0);
    await lab.locator('#shop-products').getByRole('link').last().focus();
    // The last card is taller than the space left, so it is partly covered, but never fully covered.
    await expect(lab.locator('[aria-live="polite"]')).toContainText(locale.partial);
  });
}
