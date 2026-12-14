import { expect, test } from '@playwright/test';

for (const locale of [
  { path: '/', accept: 'Aceptar' },
  { path: '/en/', accept: 'Accept' },
]) {
  test(`${locale.path} simulated banner is noninteractive and fits enlarged text`, async ({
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
    await expect(lab.getByRole('button', { name: locale.accept })).toHaveCount(0);
    const banner = lab.getByText(locale.accept, { exact: true }).locator('..');
    const fits = await banner.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return Array.from(element.children).every((child) => {
        const rect = child.getBoundingClientRect();
        return (
          rect.left >= bounds.left &&
          rect.right <= bounds.right &&
          rect.top >= bounds.top &&
          rect.bottom <= bounds.bottom
        );
      });
    });
    expect(fits).toBe(true);
  });
}
