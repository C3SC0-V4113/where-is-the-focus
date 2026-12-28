import { expect, test, type Locator, type Page } from '@playwright/test';

// In forced colors the browser replaces author backgrounds, so a state shown only by a background
// disappears. Each test compares what is painted, not which classes are present.

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
});

async function show(target: Locator) {
  await target.scrollIntoViewIfNeeded();
  // Clicks and keys only count once the island that owns the target is hydrated.
  await expect
    .poll(() =>
      target.evaluate((element) => element.closest('astro-island')?.hasAttribute('ssr') ?? false)
    )
    .toBe(false);
}

async function filledShare(track: Locator, fill: Locator) {
  const [whole, part] = [await track.boundingBox(), await fill.boundingBox()];
  return whole && part && part.height > 0 ? part.width / whole.width : 0;
}

const systemColor = (page: Page, name: string) =>
  page.evaluate((color) => {
    const probe = document.createElement('i');
    probe.style.cssText = `forced-color-adjust:none;background-color:${color}`;
    document.body.append(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }, name);

const css = (target: Locator, property: string) =>
  target.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

test('the checked radio has a dot and an unchecked one does not', async ({ page }) => {
  const group = page.getByRole('radiogroup').first();
  await show(group);
  const highlight = await systemColor(page, 'Highlight');
  const checked = group.locator('[role=radio][aria-checked=true]');
  await expect(checked).toHaveCount(1);
  const dot = checked.locator('[data-slot=radio-group-indicator] > span');
  await expect(dot).toHaveCSS('background-color', highlight);
  expect(highlight).not.toBe(await systemColor(page, 'Canvas'));

  const other = group.getByRole('radio').nth(1);
  await expect(other).toHaveAttribute('aria-checked', 'false');
  await expect(other.locator('[data-slot=radio-group-indicator]')).toHaveCount(0);
  await other.click();
  await expect(other).toHaveAttribute('aria-checked', 'true');
  await expect(other.locator('[data-slot=radio-group-indicator] > span')).toHaveCSS(
    'background-color',
    highlight
  );
  await expect(group.locator('[data-slot=radio-group-indicator]')).toHaveCount(1);
});

test('disabled radios use the system disabled color', async ({ page }) => {
  const groups = page.getByRole('radiogroup');
  await show(groups.first());
  await groups.first().getByRole('radio').last().click();
  const disabled = groups.nth(1).locator('[role=radio][data-disabled]');
  await expect(disabled).toHaveCount(4);
  const grayText = await systemColor(page, 'GrayText');
  await expect(disabled.first()).toHaveCSS('border-top-color', grayText);
  // GrayText is already the dimmed color, so opacity must not dim it again.
  await expect(disabled.first()).toHaveCSS('opacity', '1');
  const label = groups.nth(1).locator('[data-slot=label]').first();
  await expect(label).toHaveCSS('color', grayText);
  await expect(label).toHaveCSS('opacity', '1');
});

for (const [name, scope] of [
  ['code example', '#lab-fv'],
  ['install commands', '[data-testid=install-block]'],
] as const) {
  test(`the active tab is filled in the ${name}`, async ({ page }) => {
    const tabs = page.locator(scope).getByRole('tab');
    await show(tabs.first());
    const highlight = await systemColor(page, 'Highlight');
    const highlightText = await systemColor(page, 'HighlightText');
    for (const active of [1, 0]) {
      await tabs.nth(active).click();
      await expect(tabs.nth(active)).toHaveAttribute('aria-selected', 'true');
      await expect(tabs.nth(active)).toHaveCSS('background-color', highlight);
      await expect(tabs.nth(active)).toHaveCSS('color', highlightText);
      await expect(tabs.nth(1 - active)).not.toHaveCSS('background-color', highlight);
    }
  });
}

test('the active tab label is readable on its fill', async ({ page }) => {
  const tab = page.locator('#lab-fv').getByRole('tab').first();
  await show(tab);
  await tab.click();
  await expect(tab).toHaveCSS('background-color', await systemColor(page, 'Highlight'));
  await page.mouse.move(0, 0);
  const shot = (await tab.screenshot()).toString('base64');
  // Chromium can paint a Canvas plate behind the label, which computed styles do not show. Inside
  // the label's box, count the pixels painted like the fill and the ones painted like the text.
  const surface = await systemColor(page, 'Canvas');
  const share = await tab.evaluate(
    async (element, [data, behind]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      const rgb = (color: string) => {
        // Highlight can be translucent, so mix it with the surface behind the tab first.
        for (const layer of [behind!, color]) {
          context.fillStyle = layer;
          context.fillRect(0, 0, 1, 1);
        }
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      const style = getComputedStyle(element);
      const wanted = { fill: rgb(style.backgroundColor), text: rgb(style.color) };
      context.drawImage(image, 0, 0);
      const range = document.createRange();
      range.selectNodeContents(element);
      const box = element.getBoundingClientRect();
      const text = range.getBoundingClientRect();
      const scale = image.width / box.width;
      const { data: pixels } = context.getImageData(
        (text.left - box.left) * scale,
        (text.top - box.top) * scale,
        text.width * scale,
        text.height * scale
      );
      const found = { fill: 0, text: 0 };
      for (let i = 0; i < pixels.length; i += 4) {
        for (const key of ['fill', 'text'] as const) {
          const distance = [0, 1, 2].reduce(
            (sum, c) => sum + Math.abs(pixels[i + c]! - wanted[key][c]!),
            0
          );
          if (distance < 90) found[key] += 1;
        }
      }
      const total = pixels.length / 4;
      return { fill: found.fill / total, text: found.text / total };
    },
    [shot, surface]
  );
  expect(share.fill).toBeGreaterThan(0.4);
  expect(share.text).toBeGreaterThan(0.02);
});

test('a focused active tab keeps a gap between its fill and the outline', async ({ page }) => {
  const tab = page.locator('#lab-fv').getByRole('tab').first();
  await show(tab);
  await tab.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(tab).toBeFocused();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(tab).toHaveCSS('box-shadow', 'none');
  await expect(tab).toHaveCSS('outline-color', await systemColor(page, 'Highlight'));
  await expect(tab).toHaveCSS('outline-style', 'solid');
  await expect(tab).toHaveCSS('outline-width', '3px');
  expect(parseFloat(await css(tab, 'outline-offset'))).toBeGreaterThanOrEqual(2);
});

test('the slider and progress tracks are outlined and their filled part differs', async ({
  page,
}) => {
  const highlight = await systemColor(page, 'Highlight');
  const checkbox = page.getByRole('checkbox').first();
  await show(checkbox);
  await checkbox.click();
  for (const [track, fill] of [
    ['slider-track', 'slider-range'],
    ['progress-track', 'progress-indicator'],
  ]) {
    const bar = page.locator(`[data-slot=${track}]`).first();
    await show(bar);
    await expect(bar).toHaveCSS('outline-style', 'solid');
    await expect(bar).toHaveCSS('outline-width', '1px');
    const filled = bar.locator(`[data-slot=${fill}]`);
    await expect(filled).toHaveCSS('background-color', highlight);
    await expect(filled).toHaveCSS('opacity', '1');
    // Neither bar is empty or full here, so the filled part must end somewhere inside the track.
    await expect.poll(() => filledShare(bar, filled)).toBeGreaterThan(0.05);
    await expect.poll(() => filledShare(bar, filled)).toBeLessThan(0.95);
  }
});

test('only the divider separates the questions, and focus still shows', async ({ page }) => {
  const trigger = page.locator('[data-slot=accordion-trigger]').first();
  await show(trigger);
  const canvas = await systemColor(page, 'Canvas');
  await expect(trigger).toHaveCSS('border-top-color', canvas);
  await expect(trigger).toHaveCSS('border-bottom-color', canvas);
  await expect(page.locator('[data-slot=accordion-item]').first()).not.toHaveCSS(
    'border-bottom-color',
    canvas
  );
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveCSS('outline-style', 'solid');
  await expect(trigger).not.toHaveCSS('outline-color', canvas);
});
