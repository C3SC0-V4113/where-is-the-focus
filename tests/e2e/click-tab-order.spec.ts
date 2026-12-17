import { expect, test, type Locator, type Page } from '@playwright/test';

const targets = [
  '#focus-visible [data-slot="section-intro"] p:first-child',
  '#ring [data-slot="section-intro"] p:first-child',
  '#obscured [data-slot="section-intro"] p:first-child',
  '#focus-move [data-slot="section-intro"] p:first-child',
  '#ring h2[data-slot="section-title"]',
  '#questions h2[data-slot="section-title"]',
];

async function hydrateVisibleIslands(page: Page) {
  for (const id of [
    'focus-visible',
    'ring',
    'beyond-ring',
    'obscured',
    'focus-move',
    'questions',
  ]) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  for (const island of await page.locator('astro-island').all()) {
    if (await island.isVisible()) {
      await island.scrollIntoViewIfNeeded();
      await expect(island).not.toHaveAttribute('ssr');
    }
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  });
}

async function neighbours(target: Locator) {
  return target.evaluate((element) => {
    document
      .querySelectorAll('[data-tab-probe]')
      .forEach((node) => node.removeAttribute('data-tab-probe'));
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')
    ).filter(
      (node) =>
        node.tabIndex >= 0 &&
        !node.matches(':disabled') &&
        !node.closest('[inert], [aria-hidden="true"]') &&
        node.checkVisibility({ visibilityProperty: true })
    );
    candidates.forEach((node, index) => node.setAttribute('data-tab-probe', String(index)));
    const after = candidates.find(
      (node) => element.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    const before = candidates.findLast(
      (node) => element.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_PRECEDING
    );
    return {
      next: after?.getAttribute('data-tab-probe'),
      previous: before?.getAttribute('data-tab-probe'),
    };
  });
}

for (const route of ['/', '/en/']) {
  for (const selector of targets) {
    test(`${route} Tab and Shift+Tab continue from clicked content in ${selector}`, async ({
      page,
    }) => {
      await page.goto(route);
      await hydrateVisibleIslands(page);
      const paragraph = page.locator(selector).first();
      await expect(paragraph).toHaveCount(1);
      await paragraph.scrollIntoViewIfNeeded();
      const expected = await neighbours(paragraph);
      expect(expected.next).toBeDefined();
      expect(expected.previous).toBeDefined();
      await paragraph.click({ position: { x: 2, y: 2 } });
      await page.keyboard.press('Tab');
      await expect(page.locator(`[data-tab-probe="${expected.next}"]`)).toBeFocused();
      await paragraph.click({ position: { x: 2, y: 2 } });
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator(`[data-tab-probe="${expected.previous}"]`)).toBeFocused();
    });
  }

  test(`${route} fragment links focus main and Tab enters its first control`, async ({ page }) => {
    await page.goto(route);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('main#content')).toBeFocused();
    const main = page.locator('main#content');
    const first = main
      .locator('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"])')
      .first();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await page.locator('header a[href="#content"]').click();
    await expect(main).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
  });
}

for (const route of ['/', '/en/']) {
  test(`${route} a click in the code panel keeps Tab at that point`, async ({ page }) => {
    await page.goto(route);
    await hydrateVisibleIslands(page);
    const code = page.locator('#lab-fv [data-testid="code-example-content"]:visible').first();
    await code.scrollIntoViewIfNeeded();
    const expected = await neighbours(code);
    expect(expected.next).toBeDefined();
    await code.click({ position: { x: 6, y: 6 } });
    await page.keyboard.press('Tab');
    await expect(page.locator(`[data-tab-probe="${expected.next}"]`)).toBeFocused();
    expect(expected.previous).toBeDefined();
    await code.click({ position: { x: 6, y: 6 } });
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator(`[data-tab-probe="${expected.previous}"]`)).toBeFocused();
  });
}

for (const route of ['/', '/en/']) {
  test(`${route} clicking an unchecked radio focuses it and arrow keys move the selection`, async ({
    page,
  }) => {
    await page.goto(route);
    await hydrateVisibleIslands(page);
    const group = page.locator('#lab-ring [role="radiogroup"]').first();
    await group.scrollIntoViewIfNeeded();
    const radios = group.getByRole('radio');
    const first = group.locator('[role="radio"][aria-checked="false"]').first();
    await expect(first).toHaveAttribute('tabindex', '-1');
    const index = await radios.evaluateAll((nodes) =>
      nodes.findIndex((node) => node.getAttribute('aria-checked') === 'false')
    );
    const unchecked = radios.nth(index);
    await unchecked.click();
    await expect(unchecked).toBeFocused();
    await expect(unchecked).toHaveAttribute('aria-checked', 'true');
    const count = await radios.count();
    const next = radios.nth((index + 1) % count);
    await page.keyboard.press('ArrowRight');
    await expect(next).toBeFocused();
    await expect(next).toHaveAttribute('aria-checked', 'true');
  });

  test(`${route} clicking any roving-tabindex widget keeps focus on it`, async ({ page }) => {
    await page.goto(route);
    await hydrateVisibleIslands(page);
    const widgets = page.locator(
      'main [role="tab"][tabindex="-1"]:not([aria-disabled="true"]), main [role="switch"][tabindex="-1"]:not([aria-disabled="true"]), main [role="checkbox"][tabindex="-1"]:not([aria-disabled="true"])'
    );
    // Radios are covered by the test above (some become disabled as the lab state changes). Tag these first: the selector stops matching once a click makes a widget the tab stop.
    const total = await widgets.evaluateAll(
      (nodes) =>
        nodes
          .filter((node) => node.checkVisibility({ visibilityProperty: true }))
          .map((node, i) => node.setAttribute('data-widget-probe', String(i))).length
    );
    expect(total).toBeGreaterThan(0);
    for (let i = 0; i < total; i += 1) {
      const widget = page.locator(`[data-widget-probe="${i}"]`);
      await widget.scrollIntoViewIfNeeded();
      await widget.click();
      await expect(widget).toBeFocused();
    }
  });

  test(`${route} history back to #content focuses main again`, async ({ page }) => {
    await page.goto(route);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('main#content')).toBeFocused();
    await page.locator('#ring h2[data-slot="section-title"]').click();
    await page.goto(`${route}#ring`);
    await page.goBack();
    await expect(page).toHaveURL(/#content$/);
    await expect(page.locator('main#content')).toBeFocused();
  });

  test(`${route} main keeps its tabindex when only the window loses focus`, async ({ page }) => {
    await page.goto(route);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const main = page.locator('main#content');
    await expect(main).toBeFocused();
    // A window blur fires focusout while the document no longer has focus.
    await page.evaluate(() => {
      document.hasFocus = () => false;
      document
        .getElementById('content')!
        .dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    await expect(main).toHaveAttribute('tabindex', '-1');
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const route of ['/', '/en/']) {
    test(`${route} skip link still focuses main`, async ({ page }) => {
      await page.goto(route);
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await expect(page.locator('main#content')).toBeFocused();
    });
  }
});
