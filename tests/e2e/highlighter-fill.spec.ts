import { expect, test } from '@playwright/test';

import { countPixels, resolveColor } from './pixels';

for (const locale of [{ path: '/' }, { path: '/en/' }]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${locale.path} highlighter paints a solid fill with readable text in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' });
      await page.goto(locale.path);
      const link = page.locator('[data-slot="pattern-highlight"] a').first();
      await link.scrollIntoViewIfNeeded();
      const fill = await resolveColor(page, 'var(--brand)');
      const ink = await resolveColor(page, 'var(--brand-foreground)');
      const surface = await resolveColor(page, 'var(--background)');
      expect(fill).not.toBe(ink);

      // Painted pixels, not computed styles: Firefox once reported correct styles and painted no fill.
      const resting = await link.screenshot({ animations: 'disabled' });
      const restingPixels = await countPixels(page, resting, [fill]);
      // The brand-colored underline is a few pixels of the same color; a fill would be most of the box.
      expect(restingPixels.matches[0]! / restingPixels.total).toBeLessThan(0.12);

      await page.keyboard.press('Shift');
      await link.focus();
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
          )
      );
      const focused = await link.screenshot({ animations: 'disabled' });
      const pixels = await countPixels(page, focused, [fill, ink, surface]);
      expect(pixels.matches[0]! / pixels.total).toBeGreaterThan(0.3);
      // The words are drawn in a color that differs from the fill, so they can be read.
      expect(pixels.matches[1]!).toBeGreaterThan(20);
    });
  }

  test(`${locale.path} highlighter has no transition in either direction`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(locale.path);
    const link = page.locator('[data-slot="pattern-highlight"] a').first();
    await link.scrollIntoViewIfNeeded();
    await page.keyboard.press('Shift');
    const counts = await link.evaluate((element) => {
      const running = () =>
        element.getAnimations().filter((animation) => animation instanceof CSSTransition).length;
      (element as HTMLElement).focus();
      void getComputedStyle(element).backgroundColor;
      const entering = running();
      (element as HTMLElement).blur();
      void getComputedStyle(element).backgroundColor;
      return { entering, leaving: running() };
    });
    expect(counts).toEqual({ entering: 0, leaving: 0 });
  });

  test(`${locale.path} highlighter stays visible with reduced motion and in forced colors`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(locale.path);
    const link = page.locator('[data-slot="pattern-highlight"] a').first();
    await link.scrollIntoViewIfNeeded();
    await link.focus();
    expect(await link.evaluate((element) => element.getAnimations().length)).toBe(0);
    await expect(link).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' });
    await expect(link).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(link).toHaveCSS('outline-style', 'solid');
    await expect(link).toHaveCSS('outline-width', '3px');
  });

  test(`${locale.path} highlighter does not use text-clipped or gradient layers`, async ({
    page,
  }) => {
    await page.goto(locale.path);
    // Firefox paints text-clipped layers mixed with other layers wrongly, so the pattern must not use them.
    const offenders = await page.evaluate(() => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSStyleRule && rule.selectorText.includes('pattern-highlight')) {
            const text = rule.cssText;
            const hidden =
              rule.style.color === 'transparent' || rule.style.color === 'rgba(0, 0, 0, 0)';
            if (text.includes('gradient') || text.includes('background-clip') || hidden)
              found.push(text);
          }
          if ('cssRules' in rule) walk(rule.cssRules as CSSRuleList);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules);
      return found;
    });
    expect(offenders).toEqual([]);
  });

  test(`${locale.path} highlighter declares box-decoration-break: clone at rest`, async ({
    page,
  }) => {
    await page.goto(locale.path);
    const link = page.locator('[data-slot="pattern-highlight"] a').first();
    const clone = await link.evaluate((element) => {
      const style = getComputedStyle(element);
      return (
        style.getPropertyValue('box-decoration-break') ||
        style.getPropertyValue('-webkit-box-decoration-break')
      );
    });
    expect(clone).toBe('clone');
  });

  test(`${locale.path} highlighter paints the fill on every line of a wrapped link`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(locale.path);
    const link = page.locator('[data-slot="pattern-highlight"] a').first();
    await link.scrollIntoViewIfNeeded();
    // Squeeze the paragraph so the link breaks across lines.
    await page
      .locator('[data-slot="pattern-highlight"]')
      .evaluate((element) => ((element as HTMLElement).style.width = '90px'));
    await page.keyboard.press('Shift');
    await link.focus();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
    );
    const fill = await resolveColor(page, 'var(--brand)');
    const rects = await link.evaluate((element) =>
      Array.from(element.getClientRects()).map((rect) => ({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      }))
    );
    expect(rects.length).toBeGreaterThan(1);
    for (const rect of rects) {
      const png = await page.screenshot({ clip: rect, scale: 'css' });
      const pixels = await countPixels(page, png, [fill]);
      expect(pixels.matches[0]! / pixels.total).toBeGreaterThan(0.3);
    }
  });
}
