import { expect, test } from '@playwright/test';

import { getSnippetCode, snippets } from '@/lib/focus/snippets';

import { countPixels } from './pixels';

const css = getSnippetCode(snippets.subrayador, 'css', 'en');

const page = (
  styles: string
) => `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
:root { --focus-color: #1d4ed8; }
body { background: #fff; font: 20px sans-serif; }
${styles}
</style></head><body><p style="width: 120px">Read the <a href="#x">shipping terms</a> first.</p></body></html>`;

test('the copied highlighter snippet paints a solid fill and readable text when focused', async ({
  page: browserPage,
}) => {
  await browserPage.emulateMedia({ reducedMotion: 'no-preference' });
  await browserPage.setContent(page(css));
  const link = browserPage.locator('a');
  const rects = await link.evaluate((element) =>
    Array.from(element.getClientRects()).map(({ x, y, width, height }) => ({ x, y, width, height }))
  );
  expect(rects.length).toBeGreaterThan(1);
  await browserPage.keyboard.press('Shift');
  const counts = await link.evaluate((element) => {
    const running = () =>
      element.getAnimations().filter((animation) => animation instanceof CSSTransition).length;
    (element as HTMLElement).focus();
    void getComputedStyle(element).backgroundColor;
    return running();
  });
  // Focus is complete on the first frame.
  expect(counts).toBe(0);
  for (const rect of rects) {
    const png = await browserPage.screenshot({ clip: rect, scale: 'css' });
    const pixels = await countPixels(browserPage, png, ['#1d4ed8', '#ffffff']);
    // Painted pixels, not computed styles: the fill is there on every line and the words are light on it.
    expect(pixels.matches[0]! / pixels.total).toBeGreaterThan(0.3);
    expect(pixels.matches[1]!).toBeGreaterThan(10);
  }
  const leaving = await link.evaluate((element) => {
    (element as HTMLElement).blur();
    void getComputedStyle(element).backgroundColor;
    return element.getAnimations().length;
  });
  expect(leaving).toBe(0);
});

test('the copied highlighter snippet declares clone at rest and keeps an outline', async ({
  page: browserPage,
}) => {
  await browserPage.setContent(page(css));
  const link = browserPage.locator('a');
  const clone = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    return (
      style.getPropertyValue('box-decoration-break') ||
      style.getPropertyValue('-webkit-box-decoration-break')
    );
  });
  expect(clone).toBe('clone');
  expect(css).toContain('-webkit-box-decoration-break: clone');
  await browserPage.keyboard.press('Shift');
  await link.focus();
  await expect(link).toHaveCSS('outline-style', 'solid');
  await expect(link).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
});

test('the copied highlighter snippet never makes the text transparent in forced colors', async ({
  page: browserPage,
}) => {
  await browserPage.emulateMedia({ forcedColors: 'active' });
  await browserPage.setContent(page(css));
  const link = browserPage.locator('a');
  await link.focus();
  await expect(link).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await expect(link).toHaveCSS('outline-style', 'solid');
});
