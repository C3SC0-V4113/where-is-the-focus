import { expect, test } from '@playwright/test';

for (const route of ['/', '/en/']) {
  for (const width of [320, 390]) {
    test(`${route} keeps load CLS below 0.1 on a slow mobile connection at ${width}px`, async ({
      page,
      context,
      browserName,
    }) => {
      // CDP network emulation is available only for Chromium projects.
      // eslint-disable-next-line playwright/no-skipped-test
      test.skip(
        browserName !== 'chromium',
        'Network throttling uses the Chromium DevTools Protocol'
      );
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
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
      console.warn(`CLS ${route}: ${cls.toFixed(6)} ${JSON.stringify(entries)}`);
      expect(cls).toBeLessThan(0.1);
      await cdp.detach();
    });
  }
}
