import { expect, test } from '@playwright/test';

import { getSnippetCode, snippets } from '@/lib/focus/snippets';

const css = getSnippetCode(snippets.subrayador, 'css', 'en');
const fallbackCss = css.replaceAll(
  '@supports (background-clip: text)',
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
  expect(state.transitions).toBeGreaterThan(0);
  await expect(link).toHaveCSS('background-size', /^100% 100%(, 100% 100%){0,2}$/);
});

test('the copied highlighter snippet fallback shows light text on the fill', async ({
  page: browserPage,
}) => {
  await browserPage.setContent(page(fallbackCss));
  const link = browserPage.locator('a');
  await expect(link).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  await expect(link).toHaveCSS('background-image', 'none');
  await link.focus();
  await expect(link).toHaveCSS('background-image', 'none');
  await expect(link).toHaveCSS('background-color', 'rgb(29, 78, 216)');
  await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');
});
