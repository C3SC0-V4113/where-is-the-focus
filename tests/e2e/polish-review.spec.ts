import { expect, test } from '@playwright/test';

import { waitForHydration } from './hydration';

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
    await waitForHydration(faq);
    await faq.click();
    await expect(faq).toHaveAttribute('aria-expanded', 'true');
    await within('#questions [data-slot="accordion-content"]');
    await within('#lab-fv [data-testid="code-example-block"] button');
    for (const trigger of await page.locator('[data-pattern-code-trigger]').all()) {
      await trigger.scrollIntoViewIfNeeded();
      await waitForHydration(trigger);
      await trigger.click();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }
    const dialogTrigger = page.locator('#lab-modal [aria-haspopup="dialog"]').first();
    await dialogTrigger.scrollIntoViewIfNeeded();
    await waitForHydration(dialogTrigger);
    await dialogTrigger.click();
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

for (const path of ['/', '/en/']) {
  test(`${path} code tabs list contains its wrapped tabs at 320px with 200% text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addInitScript(() =>
      document.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.fontSize = '200%';
      })
    );
    await page.goto(path);
    const block = page.locator('#lab-fv [data-testid="code-example-block"]').first();
    await block.scrollIntoViewIfNeeded();
    await expect(block.locator('xpath=ancestor::astro-island[1]')).not.toHaveAttribute('ssr');
    const result = await block.evaluate((element) => {
      const list = element.querySelector('[data-slot="tabs-list"]')!;
      const area = list.getBoundingClientRect();
      const inside = (box: DOMRect, outer: DOMRect) =>
        box.left >= outer.left - 0.5 &&
        box.right <= outer.right + 0.5 &&
        box.top >= outer.top - 0.5 &&
        box.bottom <= outer.bottom + 0.5;
      const overlaps = (a: DOMRect, b: DOMRect) =>
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
      const others = Array.from(element.querySelectorAll('button')).filter(
        (button) => !list.contains(button)
      );
      const code = element.querySelector('[data-slot="code-block-content"]');
      return {
        tabsInside: tabs.map((tab) => inside(tab.getBoundingClientRect(), area)),
        grows: list.scrollHeight <= list.clientHeight,
        crossesOthers: others.some((button) => overlaps(area, button.getBoundingClientRect())),
        crossesCode: code ? overlaps(area, code.getBoundingClientRect()) : false,
      };
    });
    expect(result.tabsInside).toEqual([true, true]);
    expect(result.grows).toBe(true);
    expect(result.crossesOthers).toBe(false);
    expect(result.crossesCode).toBe(false);
  });

  test(`${path} code tabs list keeps its 32px height at 1280px`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    const block = page.locator('#lab-fv [data-testid="code-example-block"]').first();
    await block.scrollIntoViewIfNeeded();
    await expect(block.locator('xpath=ancestor::astro-island[1]')).not.toHaveAttribute('ssr');
    const height = await block
      .locator('[data-slot="tabs-list"]')
      .evaluate((element) => element.getBoundingClientRect().height);
    expect(height).toBeCloseTo(32, 0);
  });
}
