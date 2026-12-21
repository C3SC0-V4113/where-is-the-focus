import { expect, test } from '@playwright/test';

// Budgets sit between the measured result and the pre-fix result for the same harness
// (320x568: 0.077 and 0.080 before, 0.003 and 0.024 after; 412x823, PageSpeed's mobile
// viewport: 0.020 and 0.040 before, 0.002 and 0.002 after), so a regression of the
// fallback metrics fails. Both are far below the 0.1 "good" limit.
const viewports = [
  { width: 320, height: 568, budget: 0.035 },
  { width: 412, height: 823, budget: 0.008 },
];

for (const route of ['/', '/en/']) {
  for (const { width, height, budget } of viewports) {
    test(`${route} keeps load CLS below ${budget} on a slow mobile connection at ${width}x${height}`, async ({
      page,
      context,
      browserName,
    }, testInfo) => {
      // CDP network emulation is available only for Chromium projects.
      // eslint-disable-next-line playwright/no-skipped-test
      test.skip(
        browserName !== 'chromium',
        'Network throttling uses the Chromium DevTools Protocol'
      );
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 150,
        downloadThroughput: 75 * 1024,
        uploadThroughput: 75 * 1024,
      });
      // A font-specific delay models a cold connection where text is painted before fonts arrive.
      // Every WOFF2 is held until the first fallback sample has been taken, then released onto the
      // throttled connection; this keeps the "fonts not here yet" state independent of timing.
      let releaseFonts: () => void = () => {};
      const fontsHeld = new Promise<void>((resolve) => {
        releaseFonts = resolve;
      });
      await page.route('**/*.woff2', async (route) => {
        await fontsHeld;
        await route.continue();
      });
      const archivoResponse = page.waitForResponse(
        (response) => /archivo.*\.woff2/.test(response.url()),
        { timeout: 90_000 }
      );
      await page.addInitScript(() => {
        type Shift = PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
          sources?: Array<{ node?: Node }>;
        };
        const state = window as unknown as {
          clsEntries: Array<{ value: number; sources: string[] }>;
        };
        state.clsEntries = [];
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Shift[]) {
            if (!entry.hadRecentInput)
              state.clsEntries.push({
                value: entry.value,
                sources: (entry.sources ?? []).map((source) =>
                  source.node instanceof Element
                    ? `${source.node.tagName.toLowerCase()}${source.node.getAttribute('data-slot') ? `[data-slot=${source.node.getAttribute('data-slot')}]` : ''}`
                    : ''
                ),
              });
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(route, { waitUntil: 'commit' });
      // Keep the WOFF2 gate closed until the three sampled nodes exist and their font stacks are
      // applied; do not wait for load or document.fonts.ready while the downloads are held.
      const stacks = [
        ['[data-slot="hero-meta-line"]', 'Geist Variable'],
        ['h1', 'Archivo Variable'],
        ['[data-slot="hero-lede"]', 'Literata Variable'],
      ] as const;
      for (const [selector, family] of stacks) {
        await page.locator(selector).waitFor({ state: 'attached' });
        await expect
          .poll(() => page.locator(selector).evaluate((node) => getComputedStyle(node).fontFamily))
          .toContain(family);
      }
      // While the web fonts are still delayed, record which local font each fallback family
      // really resolved to. The size-adjust values are tuned for Liberation Sans and DejaVu
      // Serif only; a runner with Arial, Roboto, Georgia, etc. must fail instead of measuring
      // with untuned values.
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const platformFonts: Record<string, string[]> = {};
      for (const [label, selector] of [
        ['sans', '[data-slot="hero-meta-line"]'],
        ['display', 'h1'],
        ['serif', '[data-slot="hero-lede"]'],
      ] as const) {
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
        expect(nodeId, `${selector} must be in the DOM before sampling`).toBeGreaterThan(0);
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
        platformFonts[label] = fonts.map((font) => font.familyName);
      }
      await testInfo.attach('platform-fonts', {
        body: JSON.stringify(platformFonts, null, 2),
        contentType: 'application/json',
      });
      expect(platformFonts.sans).toEqual(['Liberation Sans']);
      expect(platformFonts.display).toEqual(['Liberation Sans']);
      expect(platformFonts.serif).toEqual(['DejaVu Serif']);
      // Let the delayed Archivo bytes arrive, then give rendering time to (not) apply them.
      releaseFonts();
      const response = await archivoResponse;
      expect(response.status()).toBe(200);
      expect(await response.finished()).toBeNull();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
            )
          )
        );
      });
      const entries = await page.evaluate(
        () =>
          (window as unknown as { clsEntries: Array<{ value: number; sources: string[] }> })
            .clsEntries
      );
      const cls = entries.reduce((sum, entry) => sum + entry.value, 0);
      await testInfo.attach('layout-shifts', {
        body: JSON.stringify({ cls, entries }, null, 2),
        contentType: 'application/json',
      });
      // Archivo is font-display: optional. The delayed WOFF2 misses the block period, so the
      // heading must stay on the metric-matched fallback for the whole page view.
      const archivoDisplay = await page.evaluate(() =>
        [...document.fonts]
          .filter((face) => face.family.replace(/["']/g, '') === 'Archivo Variable')
          .map((face) => face.display)
      );
      expect(archivoDisplay).toEqual(['optional']);
      const { nodeId } = await cdp.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: 'h1',
      });
      const { fonts: finalFonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      expect(finalFonts.map((font) => font.familyName)).toEqual(['Liberation Sans']);
      expect(cls).toBeLessThan(budget);
    });
  }
}
