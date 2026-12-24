import { readFileSync } from 'node:fs';

import { expect, test, type Locator, type Page } from '@playwright/test';

// Someone pressing Tab quickly must see the whole indicator at once: the gallery demos
// show their focused state on the first frame, with no transition running. Only leaving animates.
const routes = ['/', '/en/'];

async function keyboardFocus(page: Page, target: Locator) {
  // A key press first, so a scripted focus() matches :focus-visible like a real Tab does.
  await page.keyboard.press('Shift');
  await target.focus();
}

function demo(page: Page, index: number) {
  return page
    .locator('#beyond-ring')
    .getByRole('article')
    .nth(index)
    .locator('[data-slot=pattern-demo]');
}

// Reads the style in the same task as focus(), before any frame can advance a transition.
async function focusAndSample(target: Locator) {
  return target.evaluate((node) => {
    const element = node as HTMLElement;
    const area = element.closest('[data-slot=pattern-demo]') as HTMLElement;
    element.focus();
    const veil = area.querySelector('[data-slot=pattern-overlay-action]');
    const bar = area.querySelector('[data-slot=pattern-field-bar]');
    return {
      transitions: area
        .getAnimations({ subtree: true })
        .filter((animation) => animation instanceof CSSTransition)
        .map((animation) => (animation as CSSTransition).transitionProperty),
      bar: bar ? getComputedStyle(bar).scale : null,
      background: getComputedStyle(element).backgroundColor,
      underline: getComputedStyle(element, '::after').transform,
      size: getComputedStyle(element).backgroundSize,
      corners: getComputedStyle(element, '::before').opacity,
      veil: veil ? getComputedStyle(veil).opacity : null,
    };
  });
}

for (const route of routes) {
  test.describe(`${route} gallery first frame`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(route);
      await page.locator('#beyond-ring [data-slot=pattern-gallery]').scrollIntoViewIfNeeded();
    });

    test('field line is whole as soon as the field has focus', async ({ page }) => {
      const input = demo(page, 0).locator('input');
      await page.keyboard.press('Shift');
      const sample = await focusAndSample(input);
      expect(sample.transitions).toEqual([]);
      expect(sample.bar).toBe('1');
    });

    test('button inversion is whole as soon as the button has focus', async ({ page }) => {
      const button = demo(page, 1).getByRole('button');
      const foreground = await button.evaluate((node) => getComputedStyle(node).color);
      await page.keyboard.press('Shift');
      const sample = await focusAndSample(button);
      expect(sample.transitions).toEqual([]);
      expect(sample.background).toBe(foreground);
    });

    test('navigation underline is whole as soon as the link has focus', async ({ page }) => {
      const link = demo(page, 2).getByRole('link').first();
      await page.keyboard.press('Shift');
      const sample = await focusAndSample(link);
      expect(sample.transitions).toEqual([]);
      expect(sample.underline).toBe('matrix(1, 0, 0, 1, 0, 0)');
    });

    test('highlighter fill is whole as soon as the link has focus', async ({ page }) => {
      const link = demo(page, 3).getByRole('link').first();
      await page.keyboard.press('Shift');
      const sample = await focusAndSample(link);
      expect(sample.transitions).toEqual([]);
      expect(sample.size).toMatch(/^100% 100%(, 100% 100%){0,2}$/);
    });

    test('viewfinder corners are whole as soon as the card has focus', async ({ page }) => {
      const card = demo(page, 4).getByRole('link');
      await page.keyboard.press('Shift');
      const sample = await focusAndSample(card);
      expect(sample.transitions).toEqual([]);
      expect(sample.corners).toBe('1');
    });

    test('overlay is whole as soon as the image has focus', async ({ page }) => {
      const link = demo(page, 5).getByRole('link');
      await page.keyboard.press('Shift');
      const sample = await focusAndSample(link);
      expect(sample.transitions).toEqual([]);
      expect(sample.veil).toBe('1');
    });

    test('only leaving the field animates the line', async ({ page }) => {
      const input = demo(page, 0).locator('input');
      await keyboardFocus(page, input);
      const leaving = await input.evaluate((node) => {
        (node as HTMLElement).blur();
        return (node.closest('[data-slot=pattern-demo]') as HTMLElement)
          .getAnimations({ subtree: true })
          .filter((animation) => animation instanceof CSSTransition).length;
      });
      expect(leaving).toBeGreaterThan(0);
    });

    test('the wrapped highlighter link paints a complete fill on every line', async ({ page }) => {
      const link = demo(page, 3).getByRole('link').first();
      const clone = await link.evaluate((node) => {
        const style = getComputedStyle(node);
        return (
          style.getPropertyValue('box-decoration-break') ||
          style.getPropertyValue('-webkit-box-decoration-break')
        );
      });
      expect(clone).toBe('clone');
    });
  });
}

test('marked row keeps its text still when focus arrives', async ({ page }) => {
  // The CSS reference is the source: render its pattern 10 and compare the text before and after focus.
  const reference = readFileSync('skills/focus-creative/references/css.md', 'utf8');
  const section = /## 10\. Marked row[\s\S]*?```css\n([\s\S]*?)```/.exec(reference)![1]!;
  await page.setContent(`<!doctype html><style>
    :root { --focus-color: #1d4ed8; }
    body { font: 20px sans-serif; }
    .menu button { display: block; border: 0; background: none; font: inherit; padding: 8px 12px; }
    ${section}
  </style><div class="menu"><button type="button">Move to folder</button><button type="button">Rename</button></div>`);
  const button = page.locator('.menu button').first();
  const textWord = () =>
    button.evaluate((node) => {
      const text = Array.from(node.childNodes).find((child) => child.nodeType === Node.TEXT_NODE)!;
      const range = document.createRange();
      range.selectNodeContents(text);
      const box = range.getBoundingClientRect();
      return { left: box.left, width: box.width };
    });
  const before = await textWord();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  const after = await textWord();
  expect(after).toEqual(before);
  expect(await button.evaluate((node) => getComputedStyle(node).fontWeight)).toBe('400');
});
