import { expect, test, type Locator, type Page } from '@playwright/test';

type Rgb = readonly [number, number, number];

const routes = ['/', '/en/'] as const;
const themes = ['light', 'dark'] as const;

const gestureSelectors = {
  marker: '[data-slot="text-link"]',
  badge: '[data-slot="pattern-criteria"] a',
  point: '[data-slot="toc-link"]',
  viewfinder: 'header > a.focus-corners',
} as const;

function luminance([red, green, blue]: Rgb) {
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

function contrast(first: Rgb, second: Rgb) {
  const [high, low] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (high! + 0.05) / (low! + 0.05);
}

async function setTheme(page: Page, theme: (typeof themes)[number]) {
  await page.addInitScript((value) => localStorage.setItem('foco-theme', value), theme);
}

/** Converts any computed CSS color (oklch included) to sRGB, the way the page paints it. */
async function toRgb(page: Page, color: string): Promise<Rgb> {
  return page.evaluate((value) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d')!;
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const { data } = context.getImageData(0, 0, 1, 1);
    return [data[0]!, data[1]!, data[2]!] as const;
  }, color);
}

/** The first opaque background behind an element, walking up the tree. */
function backdropOf(locator: Locator) {
  return locator.evaluate((element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') return color;
    }
    return getComputedStyle(document.body).backgroundColor;
  });
}

/** Scrolls the element into place and marks the page as keyboard-driven. */
async function prepare(page: Page, locator: Locator) {
  await locator.scrollIntoViewIfNeeded();
  await page.keyboard.press('Shift');
}

/** Focuses the element the way a keyboard user would, so :focus-visible matches. */
async function keyboardFocus(page: Page, locator: Locator) {
  await prepare(page, locator);
  await locator.focus();
  await expect(locator).toBeFocused();
  expect(await locator.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
}

function paint(locator: Locator, pseudo?: string) {
  return locator.evaluate((element, pseudoElement) => {
    const style = getComputedStyle(element, pseudoElement ?? null);
    return {
      color: style.color,
      backgroundColor: style.backgroundColor,
      backgroundImage: style.backgroundImage,
      display: style.display,
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
      outlineOffset: style.outlineOffset,
      textDecorationColor: style.textDecorationColor,
      textDecorationLine: style.textDecorationLine,
      // WebKit exposes only the prefixed property.
      boxDecorationBreak:
        style.getPropertyValue('box-decoration-break') ||
        style.getPropertyValue('-webkit-box-decoration-break'),
      transitionDuration: style.transitionDuration,
      opacity: style.opacity,
      borderTopWidth: style.borderTopWidth,
    };
  }, pseudo);
}

/** The painted layers of a computed box-shadow, without the transparent ones Tailwind composes in. */
function visibleShadows(boxShadow: string) {
  return boxShadow
    .split(/,\s*(?![^()]*\))/)
    .filter((layer) => layer !== 'none' && !layer.includes('rgba(0, 0, 0, 0)'));
}

/** Geometry of the element and everything around it, to prove focus moves nothing. */
function surroundings(locator: Locator) {
  return locator.evaluate((element) => {
    const scope = element.closest('li, p, header, nav, footer, div') ?? element.parentElement!;
    return [...scope.querySelectorAll('*'), scope, element].map((node) => {
      const box = node.getBoundingClientRect();
      return [node.tagName, box.x, box.y, box.width, box.height] as const;
    });
  });
}

function expectSameGeometry(
  before: Awaited<ReturnType<typeof surroundings>>,
  after: Awaited<ReturnType<typeof surroundings>>
) {
  expect(after).toHaveLength(before.length);
  before.forEach((box, index) => {
    for (const axis of [1, 2, 3, 4] as const) {
      expect(Math.abs((after[index]![axis] as number) - (box[axis] as number))).toBeLessThan(0.1);
    }
  });
}

async function firstOf(page: Page, selector: string, inside?: string) {
  const scope = inside ? page.locator(inside) : page;
  const target = scope.locator(selector).first();
  await expect(target).toBeAttached();
  return target;
}

for (const route of routes) {
  for (const theme of themes) {
    test.describe(`designed focus at ${route} in ${theme}`, () => {
      test.beforeEach(async ({ page }) => {
        await setTheme(page, theme);
        await page.goto(route);
        await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark)/);
      });

      test('marker: brand fill behind the words, stable and readable', async ({ page }) => {
        const link = await firstOf(page, gestureSelectors.marker, 'main');
        const rootStyle = await page.evaluate(() => {
          const style = getComputedStyle(document.documentElement);
          return {
            brand: style.getPropertyValue('--brand'),
            brandForeground: style.getPropertyValue('--brand-foreground'),
            background: style.getPropertyValue('--background'),
          };
        });
        const brand = await toRgb(page, rootStyle.brand);
        const foreground = await toRgb(page, rootStyle.brandForeground);
        const background = await toRgb(page, await backdropOf(link));
        await prepare(page, link);
        const rest = await paint(link);
        const geometry = await surroundings(link);

        await keyboardFocus(page, link);
        const focused = await paint(link);

        expect(await toRgb(page, focused.backgroundColor)).toEqual(brand);
        expect(await toRgb(page, focused.color)).toEqual(foreground);
        expect(focused.textDecorationColor).toBe('rgba(0, 0, 0, 0)');
        expect(focused.boxDecorationBreak).toBe('clone');
        expect(focused.transitionDuration).toBe('0s');
        expect(focused.outlineStyle).toBe('solid');
        expect(focused.outlineColor).toBe('rgba(0, 0, 0, 0)');
        // Tailwind composes box-shadow from several layers; only the painted ones count.
        expect(visibleShadows(focused.boxShadow)).toHaveLength(1);
        expect(visibleShadows(focused.boxShadow)[0]).toContain('1px');
        expect(focused.backgroundColor).not.toBe(rest.backgroundColor);
        expect(contrast(foreground, brand)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(brand, background)).toBeGreaterThanOrEqual(3);
        expectSameGeometry(geometry, await surroundings(link));
      });

      test('marker flips on the blue closing section', async ({ page }) => {
        const link = await firstOf(page, gestureSelectors.marker, '[data-slot="closing"]');
        await keyboardFocus(page, link);
        const focused = await paint(link);
        const closingBackground = await toRgb(
          page,
          await page
            .locator('[data-slot="closing"]')
            .evaluate((e) => getComputedStyle(e).backgroundColor)
        );
        const fill = await toRgb(page, focused.backgroundColor);
        const ink = await toRgb(page, focused.color);
        expect(fill[0]).toBeGreaterThan(200);
        expect(contrast(ink, fill)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(fill, closingBackground)).toBeGreaterThanOrEqual(3);
        expect(focused.transitionDuration).toBe('0s');
      });

      test('marker keeps its words readable when focused and hovered inside an FAQ answer', async ({
        page,
      }) => {
        // The island hydrates when visible: scroll to it and wait, or the clicks below do nothing.
        await page.locator('#questions').scrollIntoViewIfNeeded();
        await expect(
          page.locator('#questions astro-island:not([ssr]):has([data-faq])')
        ).toHaveCount(1);
        // Closed panels are not rendered, so open every question first.
        const triggers = page.locator('#questions [data-slot="accordion-trigger"]');
        for (const trigger of await triggers.all()) await trigger.click();
        const link = page.locator(
          '#questions [data-slot="accordion-content"] a[data-slot="text-link"]'
        );
        await expect(link).toHaveCount(1);
        await expect(link).toBeVisible();
        await page.mouse.move(0, 0);
        await link.hover();
        expect(await link.evaluate((element) => element.matches(':hover'))).toBe(true);
        // Reach the link with a real Tab press from its question while the pointer rests on it.
        const item = page
          .locator('#questions [data-slot="accordion-item"]')
          .filter({ has: page.locator('a[data-slot="text-link"]') });
        await item.locator('[data-slot="accordion-trigger"]').focus();
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        expect(await link.evaluate((element) => element.matches(':focus-visible'))).toBe(true);
        // Put the pointer back on the link: hover and focus are both active when we measure.
        await link.hover();
        const focused = await paint(link);
        const fill = await toRgb(page, focused.backgroundColor);
        const ink = await toRgb(page, focused.color);
        expect(contrast(ink, fill)).toBeGreaterThanOrEqual(4.5);
        expect(fill).toEqual(
          await toRgb(
            page,
            await page.evaluate(() =>
              getComputedStyle(document.documentElement).getPropertyValue('--brand')
            )
          )
        );
      });

      test('badge: its own state colors inverted, at least 4.5:1', async ({ page }) => {
        for (const state of ['ok', 'warn']) {
          const link = page
            .locator(`${gestureSelectors.badge}:has([data-compliance="${state}"])`)
            .first();
          const badge = link.locator('[data-compliance]');
          const rest = await paint(badge);
          const background = await toRgb(page, await backdropOf(link));
          await keyboardFocus(page, link);
          const focused = await paint(badge);
          const linkPaint = await paint(link);
          const fill = await toRgb(page, focused.backgroundColor);
          const ink = await toRgb(page, focused.color);

          expect(fill).toEqual(await toRgb(page, rest.color));
          expect(ink).toEqual(await toRgb(page, rest.backgroundColor));
          expect(contrast(ink, fill)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(fill, background)).toBeGreaterThanOrEqual(3);
          expect(focused.transitionDuration).toBe('0s');
          expect(linkPaint.outlineStyle).toBe('solid');
          expect(linkPaint.outlineColor).toBe('rgba(0, 0, 0, 0)');
        }
      });

      test('point: brand square on the number and a 3px line under the row, nothing moves', async ({
        page,
      }) => {
        const link = page.locator(gestureSelectors.point).nth(3);
        const number = link.locator('[data-slot="toc-number"]');
        const brand = await toRgb(
          page,
          await page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue('--brand')
          )
        );
        await prepare(page, link);
        const restNumber = await paint(number);
        const geometry = await surroundings(link);
        const numberBox = await number.boundingBox();

        await keyboardFocus(page, link);
        const focusedNumber = await paint(number);
        const focusedLink = await paint(link);

        expect(await toRgb(page, focusedNumber.backgroundColor)).toEqual(brand);
        expect(contrast(await toRgb(page, focusedNumber.color), brand)).toBeGreaterThanOrEqual(4.5);
        expect(focusedNumber.backgroundColor).not.toBe(restNumber.backgroundColor);
        expect(focusedLink.boxShadow).toMatch(/inset/);
        expect(focusedLink.boxShadow).toContain('-3px');
        expect(focusedNumber.transitionDuration).toBe('0s');
        expect(await number.boundingBox()).toEqual(numberBox);
        expectSameGeometry(geometry, await surroundings(link));
        expect(
          contrast(
            await toRgb(
              page,
              focusedLink.boxShadow.match(/^(oklch\([^)]*\)|rgba?\([^)]*\)|color\([^)]*\))/)![1]!
            ),
            await toRgb(page, await backdropOf(link))
          )
        ).toBeGreaterThanOrEqual(3);
      });

      test('viewfinder: four corners around the logo, not clipped at the top', async ({ page }) => {
        const logo = page.locator(gestureSelectors.viewfinder);
        await expect(logo).toHaveCount(1);
        const rest = await paint(logo, '::before');
        expect(rest.opacity).toBe('0');
        await prepare(page, logo);
        const geometry = await surroundings(logo);

        await keyboardFocus(page, logo);
        const focused = await paint(logo, '::before');
        const logoPaint = await paint(logo);
        expect(focused.opacity).toBe('1');
        expect(focused.backgroundImage.match(/linear-gradient/g)).toHaveLength(8);
        expect(logoPaint.boxShadow).toBe('none');
        expect(logoPaint.outlineColor).toBe('rgba(0, 0, 0, 0)');
        expectSameGeometry(geometry, await surroundings(logo));

        const reach = await logo.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return { top: box.top - 8, left: box.left - 8, right: innerWidth - box.right - 8 };
        });
        expect(reach.top).toBeGreaterThanOrEqual(0);
        expect(reach.left).toBeGreaterThanOrEqual(0);
        expect(reach.right).toBeGreaterThanOrEqual(0);
      });

      test('language: two text links, current underlined, focused one marked, nothing on top', async ({
        page,
      }) => {
        const nav = page.getByRole('navigation', { name: route === '/' ? 'Idioma' : 'Language' });
        const links = nav.getByRole('link');
        await expect(links).toHaveCount(2);
        await expect(nav.getByRole('tab')).toHaveCount(0);
        await expect(nav.locator('[role]')).toHaveCount(0);

        for (let index = 0; index < 2; index += 1) {
          const link = links.nth(index);
          const rest = await paint(link);
          const box = (await link.boundingBox())!;
          expect(box.width).toBeGreaterThanOrEqual(24);
          expect(box.height).toBeGreaterThanOrEqual(24);
          expect(rest.borderTopWidth).toBe('0px');
          expect(rest.boxShadow).toBe('none');
          expect(rest.backgroundColor).toBe('rgba(0, 0, 0, 0)');
          const current = (await link.getAttribute('aria-current')) === 'page';
          expect(rest.textDecorationLine).toBe(current ? 'underline' : 'none');
        }

        const first = links.nth(0);
        await keyboardFocus(page, first);
        await page.keyboard.press('ArrowRight');
        await expect(first).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(links.nth(1)).toBeFocused();

        for (let index = 0; index < 2; index += 1) {
          const link = links.nth(index);
          await keyboardFocus(page, link);
          const focused = await paint(link);
          const box = (await link.boundingBox())!;
          const brand = await toRgb(
            page,
            await page.evaluate(() =>
              getComputedStyle(document.documentElement).getPropertyValue('--brand')
            )
          );
          expect(await toRgb(page, focused.backgroundColor)).toEqual(brand);
          expect(focused.textDecorationColor).toBe('rgba(0, 0, 0, 0)');
          const covered = await link.evaluate((element) => {
            const box = element.getBoundingClientRect();
            const points = [
              [box.left + 1, box.top + 1],
              [box.right - 1, box.top + 1],
              [box.left + 1, box.bottom - 1],
              [box.right - 1, box.bottom - 1],
              [box.left + box.width / 2, box.top + box.height / 2],
            ] as const;
            return points.filter(([x, y]) => {
              const top = document.elementFromPoint(x, y);
              return !(top === element || element.contains(top));
            }).length;
          });
          expect(covered, `something sits over the focused ${box.x} link`).toBe(0);
        }
      });

      test('mouse click shows no gesture', async ({ page }) => {
        await page.evaluate(() =>
          document.addEventListener('click', (event) => event.preventDefault(), true)
        );
        for (const [name, selector] of Object.entries(gestureSelectors)) {
          const target = page.locator(selector).first();
          await target.scrollIntoViewIfNeeded();
          await page.mouse.move(0, 0);
          const before = await paint(target);
          await target.click();
          await expect(target).toBeFocused();
          await page.mouse.move(0, 0);
          expect(await target.evaluate((e) => e.matches(':focus-visible')), name).toBe(false);
          const after = await paint(target);
          expect(after.backgroundColor, name).toBe(before.backgroundColor);
          expect(after.boxShadow, name).toBe(before.boxShadow);
          expect(after.color, name).toBe(before.color);
        }
        const badge = page.locator(`${gestureSelectors.badge} [data-compliance]`).first();
        const before = await paint(badge);
        await page.locator(gestureSelectors.badge).first().click();
        expect((await paint(badge)).backgroundColor).toBe(before.backgroundColor);
      });
    });
  }

  test(`every gesture and the ring appear complete on the first frame at ${route}`, async ({
    page,
  }) => {
    // No reducedMotion emulation on purpose: the gesture must not rely on it.
    await page.goto(route);
    const targets = [
      ...Object.values(gestureSelectors).map((selector) => [selector, 'gesture'] as const),
      ['a[href="#content"]:not([class*="focus-corners"])', 'ring'],
      ['header [role="group"] button', 'ring'],
      ['[role="tab"]', 'ring'],
      ['[role="switch"]', 'ring'],
      ['[role="checkbox"]', 'ring'],
      ['[role="radio"]', 'ring'],
      ['main button:not([role]):not([aria-expanded])', 'ring'],
    ] as const;
    await page.keyboard.press('Shift');
    for (const [selector, kind] of targets) {
      const target = page.locator(selector).first();
      await expect(target, selector).toBeAttached();
      await target.scrollIntoViewIfNeeded();
      const result = await target.evaluate(async (element) => {
        // Read the part that is actually painted too: the badge, the number square, the corners.
        const parts: [Element, string | null][] = [
          [element, null],
          ...[...element.querySelectorAll('[data-compliance], [data-slot="toc-number"]')].map(
            (part): [Element, string | null] => [part, null]
          ),
          [element, '::before'],
        ];
        const read = () =>
          parts
            .map(([part, pseudo]) => {
              const style = getComputedStyle(part, pseudo);
              return `${style.backgroundColor}|${style.color}|${style.boxShadow}|${style.outlineColor}|${style.textDecorationColor}|${style.opacity}|${style.backgroundImage.length}`;
            })
            .join('#');
        const before = read();
        (element as HTMLElement).focus();
        const sync = read();
        const later = await new Promise<string>((resolve) =>
          setTimeout(() => resolve(read()), 700)
        );
        return { before, sync, later, focusVisible: element.matches(':focus-visible') };
      });
      expect(result.focusVisible, selector).toBe(true);
      expect(result.sync, `${kind} ${selector} was still animating on the first frame`).toBe(
        result.later
      );
      expect(result.sync, `${selector} changed nothing on focus`).not.toBe(result.before);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    }
  });

  test(`a two-line link keeps a closed marker at 320px at ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(route);
    const wrapped = await page.evaluate(() => {
      const links = [...document.querySelectorAll<HTMLElement>('[data-slot="text-link"]')];
      const index = links.findIndex((link) => link.getClientRects().length > 1);
      return index;
    });
    expect(wrapped, 'no marker link wraps at 320px').toBeGreaterThanOrEqual(0);
    const link = page.locator(gestureSelectors.marker).nth(wrapped);
    await prepare(page, link);
    const geometry = await surroundings(link);
    await keyboardFocus(page, link);
    const focused = await paint(link);
    expect(focused.boxDecorationBreak).toBe('clone');
    expect(focused.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(visibleShadows(focused.boxShadow)[0]).toContain('1px');
    expectSameGeometry(geometry, await surroundings(link));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test(`forced colors draw a system outline for every gesture at ${route}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto(route);
    for (const [name, selector] of Object.entries(gestureSelectors)) {
      const target = page.locator(selector).first();
      await keyboardFocus(page, target);
      const focused = await paint(target);
      expect(focused.outlineStyle, name).toBe('solid');
      expect(focused.outlineWidth, name).toBe('3px');
      expect(focused.outlineColor, name).not.toBe('rgba(0, 0, 0, 0)');
      expect(focused.boxShadow, name).toBe('none');
      // The words stay readable: text color and fill are the system pair, never the same.
      const inner = await target.evaluate((element) => {
        const style = getComputedStyle(element.querySelector('[data-compliance]') ?? element);
        return [style.color, style.backgroundColor];
      });
      expect(inner[0], name).not.toBe(inner[1]);
    }
    const corners = await paint(page.locator(gestureSelectors.viewfinder), '::before');
    expect(corners.display).toBe('none');
  });

  test(`Tab order follows the DOM and the language links are plain stops at ${route}`, async ({
    page,
  }) => {
    await page.goto(route);
    const expectedCount = await page.evaluate(() => {
      const selector = 'a[href], button, input, select, textarea, summary, [tabindex]';
      const stops = [...document.querySelectorAll<HTMLElement>(selector)].filter(
        (element) =>
          !element.matches(':disabled') &&
          getComputedStyle(element).visibility !== 'hidden' &&
          element.getClientRects().length > 0 &&
          !element.closest('[hidden], [inert]')
      );
      // Roving widgets move their tabindex while focus moves, so keep every candidate in DOM order.
      const win = window as unknown as { __stops: HTMLElement[] };
      win.__stops = stops;
      // Remember who was tabbable at load: islands hydrating during the walk rewrite tabindex.
      (window as unknown as { __atLoad: Set<Element> }).__atLoad = new Set(
        stops.filter((element) => element.tabIndex >= 0)
      );
      return stops.filter((element) => element.tabIndex >= 0).length;
    });
    expect(expectedCount).toBeGreaterThan(20);

    // Tab through the whole page until focus leaves it (<body>) or wraps to the first stop.
    const walked: {
      index: number;
      label: string;
      href: string | null;
      body: boolean;
      native: boolean;
    }[] = [];
    for (let step = 0; step < expectedCount + 40; step += 1) {
      await page.keyboard.press('Tab');
      walked.push(
        await page.evaluate(() => {
          const stops = (window as unknown as { __stops: Element[] }).__stops;
          const active = document.activeElement as HTMLElement;
          return {
            index: stops.indexOf(active),
            label: active.outerHTML.slice(0, 60),
            href: active.getAttribute('href'),
            body: active === document.body,
            // Firefox makes scrollable boxes tab stops on its own; they are not part of the page's order.
            native: stops.indexOf(active) === -1 && active.scrollHeight > active.clientHeight,
          };
        })
      );
    }
    const reached = walked.filter(({ native }) => !native);
    const end = reached.findIndex(
      ({ body, index }, position) =>
        position > 0 &&
        // Left the page, wrapped to the first stop, or (Firefox) stayed on the last stop.
        (body || index === reached[0]!.index || index === reached[position - 1]!.index)
    );
    expect(
      end,
      `Tab never left or wrapped the page; last stops: ${JSON.stringify(reached.slice(-4))}`
    ).toBeGreaterThan(20);
    const stops = reached.slice(0, end);

    // Every stop is a real DOM stop, and the order never goes backwards anywhere on the page.
    stops.forEach(({ index, label }, position) => {
      expect(index, `Tab reached ${label}, which is not a DOM stop`).toBeGreaterThan(-1);
      expect(index, `Tab reached ${label} out of DOM order`).toBeGreaterThan(
        stops[position - 1]?.index ?? -1
      );
    });
    // Nothing that is tabbable once the page has settled is skipped.
    const skipped = await page.evaluate(
      (visited) => {
        // Judged after the walk: scrolling hydrates islands and rewrites some tabindex values.
        const stops = (window as unknown as { __stops: HTMLElement[] }).__stops;
        const atLoad = (window as unknown as { __atLoad: Set<Element> }).__atLoad;
        return (
          stops
            // Only elements that were tabbable both at load and after the walk: hydration may flip others.
            .filter((element) => element.tabIndex >= 0 && atLoad.has(element))
            .filter((element) => !visited.includes(stops.indexOf(element)))
            .map((element) => element.outerHTML.slice(0, 60))
        );
      },
      stops.map(({ index }) => index)
    );
    expect(skipped).toEqual([]);
    // The skip link (twice: the page link and the logo), then the two language links.
    expect(stops.slice(0, 4).map(({ href }) => href)).toEqual([
      '#content',
      '#content',
      '/',
      '/en/',
    ]);
  });
}
