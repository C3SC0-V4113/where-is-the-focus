import { expect, test } from '@playwright/test';

// Budgets sit between the measured result and the pre-fix result for the same harness
// (320x568: 0.077 and 0.080 before, 0.006 and 0.026 after; 412x823, PageSpeed's mobile
// viewport: 0.020 and 0.040 before, 0.004 and 0.004 after), so a regression of the
// fallback metrics fails. Both are far below the 0.1 "good" limit.
const viewports = [
  { width: 320, height: 568, budget: 0.05 },
  { width: 412, height: 823, budget: 0.015 },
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
      await page.route('**/*.woff2', async (route) => {
        await new Promise<void>((resolve) => setTimeout(resolve, 2_000));
        await route.continue();
      });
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
      await page.goto(route);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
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
      // The result relies on the local() fallback faces; fail loudly if the machine lacks
      // those system fonts instead of silently measuring a different fallback.
      const loadedFallbacks = await page.evaluate(() =>
        [
          ...new Set(
            [...document.fonts]
              .filter((face) => face.status === 'loaded')
              .map((face) => face.family)
          ),
        ].filter((family) => family.includes('Fallback'))
      );
      expect(loadedFallbacks.some((family) => family.startsWith('Archivo Fallback'))).toBe(true);
      expect(loadedFallbacks.some((family) => family.startsWith('Literata Fallback'))).toBe(true);
      expect(loadedFallbacks.some((family) => family.startsWith('Geist Fallback'))).toBe(true);
      expect(cls).toBeLessThan(budget);
    });
  }
}
