import { expect, test } from '@playwright/test';

for (const path of ['/', '/en/']) {
  test(`${path} keeps key controls inside the viewport with 200% text at 320px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addInitScript(() =>
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.fontSize = '200%';
      })
    );
    await page.goto(path);
    const within = async (selector: string) => {
      const element = page.locator(selector).first();
      await element.scrollIntoViewIfNeeded();
      const bounds = await element.evaluate((node) => {
        const box = node.getBoundingClientRect();
        return { left: box.left, right: box.right, width: innerWidth };
      });
      expect(bounds.left).toBeGreaterThanOrEqual(0);
      expect(bounds.right).toBeLessThanOrEqual(bounds.width);
    };
    await within('header [data-slot="toggle-group-item"]:last-child');
    await within('#lab-fv button');
    await within('#lab-ring input[type="range"]');
    await within('#lab-scroll-padding [role="switch"], #lab-scroll-padding button[aria-checked]');
    await within('#lab-modal [aria-haspopup="dialog"]');
    const faq = page.locator('#questions [data-slot="accordion-trigger"]').first();
    await faq.scrollIntoViewIfNeeded();
    await faq.click();
    await expect(faq).toHaveAttribute('aria-expanded', 'true');
    await within('#questions [data-slot="accordion-content"]');
    await within('#lab-fv [data-testid="code-example-block"] button');
    for (const trigger of await page.locator('[data-pattern-code-trigger]').all()) {
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }
    await page.locator('#lab-modal [aria-haspopup="dialog"]').first().click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
  });
}
