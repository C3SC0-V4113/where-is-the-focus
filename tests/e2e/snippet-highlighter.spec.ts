import { expect, test } from '@playwright/test';

import { getSnippetCode, snippets } from '@/lib/focus/snippets';

const css = getSnippetCode(snippets.subrayador, 'css', 'en');
const fallbackCss = css.replaceAll(
  '@supports (background: linear-gradient(#000 0 0) text)',
  '@supports (not (display: block))'
);

const page = (styles: string) => `<!doctype html><html><head><style>
:root { --focus-color: #1d4ed8; }
body { background: #fff; font: 20px sans-serif; }
${styles}
</style></head><body><p>Read the <a href="#x">shipping terms</a> first.</p></body></html>`;

test('the copied highlighter snippet keeps its layers and sweep when focused', async ({
  page: browserPage,
}) => {
  await browserPage.emulateMedia({ reducedMotion: 'no-preference' });
  await browserPage.setContent(page(css));
  const link = browserPage.locator('a');
  await expect(link).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await link.focus();
  const state = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      color: style.color,
      layers: style.backgroundImage.split('linear-gradient(').length - 1,
      clip: style.backgroundClip,
      transitions: element.getAnimations().length,
    };
  });
  expect(state.color).toBe('rgba(0, 0, 0, 0)');
  expect(state.layers).toBe(3);
  expect(state.clip.startsWith('text')).toBe(true);
  // Focus is complete on the first frame; only leaving sweeps.
  expect(state.transitions).toBe(0);
  await expect(link).toHaveCSS('background-size', /^100% 100%(, 100% 100%){0,2}$/);
  const leaving = await link.evaluate((element) => {
    (element as HTMLElement).blur();
    return element.getAnimations().length;
  });
  expect(leaving).toBeGreaterThan(0);
});

test('the copied highlighter snippet paints every line of a wrapped link', async ({
  page: browserPage,
}) => {
  await browserPage.setContent(page(css));
  const clone = await browserPage.locator('a').evaluate((element) => {
    const style = getComputedStyle(element);
    return (
      style.getPropertyValue('box-decoration-break') ||
      style.getPropertyValue('-webkit-box-decoration-break')
    );
  });
  expect(clone).toBe('clone');
  expect(css).toContain('-webkit-box-decoration-break: clone');
});

test('the copied highlighter snippet fallback keeps dark text and a visible outline', async ({
  page: browserPage,
}) => {
  await browserPage.setContent(page(fallbackCss));
  const link = browserPage.locator('a');
  await expect(link).toHaveCSS('background-image', 'none');
  await expect(link).toHaveCSS('color', 'rgb(23, 23, 23)');
  await link.focus();
  await expect(link).toHaveCSS('background-image', 'none');
  await expect(link).toHaveCSS('color', 'rgb(23, 23, 23)');
  await expect(link).toHaveCSS('outline-style', 'solid');
  await expect(link).toHaveCSS('outline-width', '2px');
  await expect(link).toHaveCSS('outline-color', 'rgb(29, 78, 216)');
});

test('the copied highlighter snippet never makes the text transparent in forced colors', async ({
  page: browserPage,
}) => {
  await browserPage.emulateMedia({ forcedColors: 'active' });
  await browserPage.setContent(page(css));
  const link = browserPage.locator('a');
  await link.focus();
  await expect(link).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await expect(link).toHaveCSS('background-image', 'none');
});

test('the copied highlighter snippet does not animate with reduced motion', async ({
  page: browserPage,
}) => {
  await browserPage.emulateMedia({ reducedMotion: 'reduce' });
  await browserPage.setContent(page(css));
  const link = browserPage.locator('a');
  await link.focus();
  expect(await link.evaluate((element) => element.getAnimations().length)).toBe(0);
  await expect(link).toHaveCSS('background-size', /^100% 100%(, 100% 100%){0,2}$/);
});
