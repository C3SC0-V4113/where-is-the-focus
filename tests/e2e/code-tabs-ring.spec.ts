import { expect, test } from '@playwright/test';

for (const path of ['/', '/en/']) {
  for (const forcedColors of ['none', 'active'] as const) {
    test(`${path} code tab focus ring is not clipped by an overflow container (forced colors ${forcedColors})`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors });
      await page.goto(path);
      const block = page.locator('#lab-fv [data-testid="code-example-block"]').first();
      await block.scrollIntoViewIfNeeded();
      await expect(page.locator('#lab-fv astro-island[ssr]')).toHaveCount(0);
      const tab = block.getByRole('tab').first();
      await tab.focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowLeft');
      await expect(tab).toBeFocused();
      const clipped = await tab.evaluate((element) => {
        // 2px offset plus 5px ring, the widest extent used by the global focus ring.
        const reach = 7;
        const box = element.getBoundingClientRect();
        const found: string[] = [];
        for (let node = element.parentElement; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
            const area = node.getBoundingClientRect();
            const inside =
              box.left - reach >= area.left &&
              box.right + reach <= area.right &&
              box.top - reach >= area.top &&
              box.bottom + reach <= area.bottom;
            if (!inside) found.push(`${node.tagName}[${node.getAttribute('data-slot') ?? ''}]`);
          }
          if (node.getAttribute('data-slot') === 'code-block') break;
        }
        return found;
      });
      expect(clipped).toEqual([]);
    });
  }
}
