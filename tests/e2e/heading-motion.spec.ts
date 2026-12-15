import { expect, test, type Page } from '@playwright/test';

const routes = ['/', '/en/'] as const;
const titles = '[data-slot=section] h2[data-slot=section-title]';

const supportsViewTimeline = (page: Page) =>
  page.evaluate(() => CSS.supports('animation-timeline', 'view()'));

/** Runs `check` only where view timeline support matches `wanted`; otherwise annotates a skip. */
async function whenViewTimeline(page: Page, wanted: boolean, check: () => Promise<void>) {
  if ((await supportsViewTimeline(page)) !== wanted) {
    test.info().annotations.push({
      type: 'skip',
      description: `Needs view timeline support to be ${wanted}.`,
    });
    return;
  }
  await check();
}

const headingStyles = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      const { animationName, opacity, transform } = style;
      const animationTimeline = style.getPropertyValue('animation-timeline');
      return { animationName, animationTimeline, opacity, transform };
    })
  );

for (const route of routes) {
  test.describe(route, () => {
    test('section titles are driven by the view timeline with normal motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);
      await whenViewTimeline(page, true, async () => {
        const styles = await headingStyles(page, titles);
        expect(styles.length).toBeGreaterThanOrEqual(7);
        for (const style of styles) {
          expect(style.animationName).toBe('heading-rise');
          expect(style.animationTimeline).toContain('view');
          expect(style.opacity).toBe('1');
        }
      });
    });

    test('the title transform changes between outside and inside the viewport', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);
      await whenViewTimeline(page, true, async () => {
        const title = page.locator('#h-questions');
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect
          .poll(() => title.evaluate((el) => getComputedStyle(el).transform))
          .not.toBe('none');
        const outside = await title.evaluate((el) => getComputedStyle(el).transform);

        await title.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        // Settled, the animated value is the identity matrix rather than the keyword.
        await expect
          .poll(() => title.evaluate((el) => getComputedStyle(el).transform))
          .toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
        expect(outside).toMatch(/^matrix\(1, 0, 0, 1, 0, \d+/);
      });
    });

    test('without view timeline support the titles stay in place and fully visible', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);
      await whenViewTimeline(page, false, async () => {
        const styles = await headingStyles(page, titles);
        expect(styles.length).toBeGreaterThanOrEqual(7);
        for (const style of styles) {
          expect(style.animationName).toBe('none');
          expect(style.transform).toBe('none');
          expect(style.opacity).toBe('1');
        }
      });
    });

    test('reduced motion removes the title, hint dot, and ring animations', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(route);

      const styles = await headingStyles(page, titles);
      expect(styles.length).toBeGreaterThanOrEqual(7);
      for (const style of styles) {
        expect(style.animationName).toBe('none');
        expect(style.transform).toBe('none');
        expect(style.opacity).toBe('1');
      }
      const dot = await page
        .locator('[data-slot=hero-tab-hint-dot]')
        .evaluate((el) => getComputedStyle(el).animationName);
      expect(dot).toBe('none');
      const ring = await page
        .locator('[data-slot=hero-ringed]')
        .evaluate((el) => getComputedStyle(el, '::after').animationName);
      expect(ring).toBe('none');
    });

    test('the hint dot pulses with normal motion and is decorative', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);

      const dot = page.locator('[data-slot=hero-tab-hint-dot]');
      await expect(dot).toHaveAttribute('aria-hidden', 'true');
      expect(await dot.evaluate((el) => getComputedStyle(el).animationName)).toBe('hint-pulse');
    });

    test('the hint pulse keyframes are unique and dim the dot to 0.25 mid-cycle', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);

      const keyframeRules = await page.evaluate(() => {
        const names: string[] = [];
        const walk = (rules: CSSRuleList) => {
          for (const rule of rules) {
            if (rule instanceof CSSKeyframesRule) names.push(rule.name);
            else if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules);
          }
        };
        for (const sheet of document.styleSheets) walk(sheet.cssRules);
        return names.filter((name) => name === 'hint-pulse').length;
      });
      expect(keyframeRules).toBe(1);

      const midOpacity = await page.locator('[data-slot=hero-tab-hint-dot]').evaluate((dot) => {
        const [animation] = dot.getAnimations();
        animation?.pause();
        if (animation) animation.currentTime = 1000;
        return getComputedStyle(dot).opacity;
      });
      expect(midOpacity).toBe('0.25');
    });

    test('reduced motion stops the lab switch thumb from sliding', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(route);

      const thumb = page.locator('#lab-scroll-padding [data-slot=switch-thumb]');
      await expect(thumb).toHaveCount(1);
      await expect(thumb).toHaveCSS('transition-duration', '0s');
    });

    test('the closing title and footer references title do not animate', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);

      for (const selector of ['#h-close', 'footer h2']) {
        const [style] = await headingStyles(page, selector);
        expect(style?.animationName).toBe('none');
        expect(style?.transform).toBe('none');
      }
    });
  });
}

test.describe('Wrangler 404', () => {
  test.use({ ignoreHTTPSErrors: true });
  for (const path of ['/x', '/en/x']) {
    test(`${path} h1 does not animate`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(`https://127.0.0.1:8787${path}`);

      const [style] = await headingStyles(page, 'h1');
      expect(style?.animationName).toBe('none');
      expect(style?.transform).toBe('none');
    });
  }
});
