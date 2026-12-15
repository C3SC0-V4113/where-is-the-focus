import { expect, test } from '@playwright/test';

for (const locale of [
  { path: '/', accept: 'Aceptar', width: 'Grosor', heading: 'El foco también es diseño' },
  { path: '/en/', accept: 'Accept', width: 'Width', heading: 'Focus is design too' },
]) {
  test(`${locale.path} slider exposes units without a redundant live output`, async ({ page }) => {
    await page.goto(locale.path);
    const lab = page.locator('#lab-ring');
    await lab.scrollIntoViewIfNeeded();
    await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
    const slider = lab.getByRole('slider', { name: locale.width });
    await expect(slider).toHaveAttribute('aria-valuetext', /px/);
    const before = Number(await slider.getAttribute('aria-valuenow'));
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', `${before + 1}px`);
    await expect(lab.locator('[data-lab-ring-range] output')).toHaveCount(0);
    await expect(lab.locator('[data-lab-verdict][aria-live="polite"]')).toHaveCount(1);
  });
}
