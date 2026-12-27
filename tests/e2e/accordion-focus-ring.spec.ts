import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const routes = [
  { path: '/', question: '«El anillo se ve feo»' },
  { path: '/en/', question: '“The ring looks ugly”' },
] as const;

type Theme = 'light' | 'dark';

async function loadFaq(page: Page, path: string, theme: Theme) {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((storedTheme: Theme) => {
    localStorage.setItem('foco-theme', storedTheme);
  }, theme);
  await page.goto(path);

  const section = page.locator('#questions');
  await section.scrollIntoViewIfNeeded();
  await expect(page.locator('#questions astro-island:not([ssr]):has([data-faq])')).toHaveCount(1);
  await expect
    .poll(() => page.locator('html').evaluate((element) => element.classList.contains('dark')))
    .toBe(theme === 'dark');

  const trigger = page.getByRole('button', {
    name: routes.find((route) => route.path === path)!.question,
  });
  await expect(trigger).toBeVisible();
  return { section, trigger };
}

async function tabToTrigger(page: Page, trigger: Locator) {
  const maxTabs = await page
    .locator(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]'
    )
    .count();

  for (let tab = 0; tab <= maxTabs; tab += 1) {
    await page.keyboard.press('Tab');
    if (await trigger.evaluate((element) => document.activeElement === element)) {
      await expect(trigger).toBeFocused();
      await expect
        .poll(() => trigger.evaluate((element) => element.matches(':focus-visible')))
        .toBe(true);
      await expectFocusRingNotClipped(trigger);
      await trigger.evaluate((element) => element.scrollIntoView({ block: 'center' }));
      await expect(trigger).toBeFocused();
      await expect
        .poll(() => trigger.evaluate((element) => element.matches(':focus-visible')))
        .toBe(true);
      return;
    }
  }

  throw new Error('Tab did not reach the first FAQ accordion trigger.');
}

async function expectNoFullFocusFrame(trigger: Locator) {
  const styles = await trigger.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      outlineStyle: computed.outlineStyle,
      outlineWidth: computed.outlineWidth,
      outlineColor: computed.outlineColor,
      borderColors: [
        computed.borderTopColor,
        computed.borderRightColor,
        computed.borderBottomColor,
        computed.borderLeftColor,
      ],
    };
  });

  expect(styles.outlineStyle === 'none' || styles.outlineColor === 'rgba(0, 0, 0, 0)').toBe(true);
  expect(styles.borderColors).toEqual([
    'rgba(0, 0, 0, 0)',
    'rgba(0, 0, 0, 0)',
    'rgba(0, 0, 0, 0)',
    'rgba(0, 0, 0, 0)',
  ]);
  await expectNoVisibleBoxShadow(trigger);
}

async function expectNoVisibleBoxShadow(trigger: Locator) {
  const invisible = await trigger.evaluate((element) => {
    const boxShadow = getComputedStyle(element).boxShadow;
    if (boxShadow === 'none') return true;

    const layers = boxShadow.split(/,(?![^()]*\))/);
    const context = document.createElement('canvas').getContext('2d');
    if (!context || layers.length === 0) return false;

    return layers.every((layer) => {
      const firstLength = layer.search(/-?\d*\.?\d+px/);
      if (firstLength === -1) return false;
      const color = layer.slice(0, firstLength).trim();
      const lengths = layer.match(/-?\d*\.?\d+px/g)?.map(Number.parseFloat) ?? [];
      if (lengths.length !== 4 || lengths.some((length) => length !== 0)) return false;

      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[3] === 0;
    });
  });

  expect(invisible).toBe(true);
}

/**
 * Reads the viewfinder from the trigger's `focus-corners` pseudo-element: its box and its eight
 * gradient bars (two per corner), resolved to the same geometry the old corner elements had.
 */
async function readCorners(trigger: Locator) {
  return trigger.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const pseudo = getComputedStyle(element, '::before');
    const topLevel = (value: string) => {
      const parts: string[] = [];
      let depth = 0;
      let start = 0;
      for (let index = 0; index < value.length; index += 1) {
        const char = value[index];
        if (char === '(') depth += 1;
        else if (char === ')') depth -= 1;
        else if (char === ',' && depth === 0) {
          parts.push(value.slice(start, index).trim());
          start = index + 1;
        }
      }
      parts.push(value.slice(start).trim());
      return parts;
    };
    const sizes = topLevel(pseudo.backgroundSize).map((size) => size.split(' ').map(parseFloat));
    const places = topLevel(pseudo.backgroundPosition).map((place) => place.split(' '));
    const images = topLevel(pseudo.backgroundImage);
    const boxLeft = rect.left + element.clientLeft + parseFloat(pseudo.left);
    const boxTop = rect.top + element.clientTop + parseFloat(pseudo.top);
    const boxRight = boxLeft + parseFloat(pseudo.width);
    const boxBottom = boxTop + parseFloat(pseudo.height);
    // Forced colors removes the pseudo-element, so there is nothing to measure.
    const bars = (pseudo.display === 'none' ? [] : images).map((image, index) => {
      const [width, height] = sizes[index]!;
      const [x, y] = places[index]!;
      const left = x === '0%' ? boxLeft : boxRight - width!;
      const top = y === '0%' ? boxTop : boxBottom - height!;
      const stops = topLevel(image.slice(image.indexOf('(') + 1, image.lastIndexOf(')')));
      return {
        side: [x === '0%' ? -1 : 1, y === '0%' ? -1 : 1] as [number, number],
        width: width!,
        height: height!,
        left,
        top,
        right: left + width!,
        bottom: top + height!,
        // Computed stops carry their position (`0px`); only the color matters here.
        color: stops[0]!.replace(/\s+0px$/, ''),
        flat: stops.length === 2 && stops[0] === stops[1],
      };
    });
    const probe = document.createElement('span');
    probe.style.color = getComputedStyle(document.documentElement)
      .getPropertyValue('--brand-text')
      .trim();
    document.body.append(probe);
    const brandText = getComputedStyle(probe).color;
    probe.remove();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');
    const luminance = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const channels = [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((channel) => {
        const value = channel / 255;
        const low = value / 12.92;
        const high = ((value + 0.055) / 1.055) ** 2.4;
        return low + (high - low) * Number(value > 0.04045);
      });
      return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
    };
    const effectiveBackground = () => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 1, 1);
      const backgrounds: string[] = [];
      for (let node: Element | null = element; node; node = node.parentElement) {
        backgrounds.push(getComputedStyle(node).backgroundColor);
      }
      backgrounds.reverse().forEach((color) => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      });
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return `rgb(${red} ${green} ${blue})`;
    };
    const background = effectiveBackground();
    const contrast = (color: string) =>
      (Math.max(luminance(color), luminance(background)) + 0.05) /
      (Math.min(luminance(color), luminance(background)) + 0.05);
    return {
      expectedColor: brandText,
      display: pseudo.display,
      content: pseudo.content,
      opacity: Number(pseudo.opacity),
      position: pseudo.position,
      pointerEvents: pseudo.pointerEvents,
      backgroundRepeat: pseudo.backgroundRepeat,
      box: { left: boxLeft, top: boxTop, right: boxRight, bottom: boxBottom },
      bars: bars.map((bar) => ({ ...bar, contrast: contrast(bar.color) })),
      trigger: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
    };
  });
}

async function expectViewfinderCorners(trigger: Locator, visible: boolean) {
  const result = await readCorners(trigger);

  // Eight bars, two per corner: a 18x3 across and a 3x18 down, each a flat brand-text fill.
  expect(result.bars).toHaveLength(8);
  expect(result.position).toBe('absolute');
  expect(result.pointerEvents).toBe('none');
  expect(result.opacity).toBe(visible ? 1 : 0);
  // An empty generated box: nothing for the accessibility tree to announce.
  expect(result.content).toBe('""');
  expect(result.backgroundRepeat.split(',').every((repeat) => repeat.trim() === 'no-repeat')).toBe(
    true
  );
  for (const bar of result.bars) {
    expect(bar.flat).toBe(true);
    expect(bar.color).toBe(result.expectedColor);
    expect(bar.contrast).toBeGreaterThanOrEqual(3);
    expect([bar.width, bar.height].sort((a, b) => a - b)).toEqual([3, 18]);
  }
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].map((y) => ({
      quadrant: [x, y],
      bars: result.bars.filter(({ side }) => side[0] === x && side[1] === y),
    }))
  );
  for (const corner of corners) {
    expect(corner.bars).toHaveLength(2);
    expect(corner.bars.filter((bar) => bar.width === 18 && bar.height === 3)).toHaveLength(1);
    expect(corner.bars.filter((bar) => bar.width === 3 && bar.height === 18)).toHaveLength(1);
  }

  if (visible) {
    const positions = corners.map(({ quadrant, bars }) => {
      const [x, y] = quadrant as [number, number];
      const left = Math.min(...bars.map((bar) => bar.left));
      const top = Math.min(...bars.map((bar) => bar.top));
      const right = Math.max(...bars.map((bar) => bar.right));
      const bottom = Math.max(...bars.map((bar) => bar.bottom));
      expect(right - left).toBe(18);
      expect(bottom - top).toBe(18);
      return {
        x: x < 0 ? left - result.trigger.left : right - result.trigger.right,
        y: y < 0 ? top - result.trigger.top : bottom - result.trigger.bottom,
        quadrant,
      };
    });
    expect(positions.map(({ quadrant }) => quadrant)).toEqual([
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]);
    for (const { x, y } of positions) {
      expect(Math.round(Math.abs(x))).toBeGreaterThanOrEqual(7);
      expect(Math.round(Math.abs(x))).toBeLessThanOrEqual(8);
      expect(Math.round(Math.abs(y))).toBeGreaterThanOrEqual(7);
      expect(Math.round(Math.abs(y))).toBeLessThanOrEqual(8);
    }
  }
}

/** The four 18x18 corner squares the viewfinder paints, as page rectangles. */
async function cornerSquares(trigger: Locator) {
  const { bars } = await readCorners(trigger);
  if (bars.length === 0) return [];
  return [-1, 1].flatMap((x) =>
    [-1, 1].map((y) => {
      const own = bars.filter(({ side }) => side[0] === x && side[1] === y);
      return {
        left: Math.min(...own.map((bar) => bar.left)),
        top: Math.min(...own.map((bar) => bar.top)),
        right: Math.max(...own.map((bar) => bar.right)),
        bottom: Math.max(...own.map((bar) => bar.bottom)),
      };
    })
  );
}

async function expectNoFocusRingTransition(trigger: Locator) {
  const result = await trigger.evaluate((element) => {
    const computed = getComputedStyle(element);
    const runningTransitions = element
      .getAnimations()
      .filter(
        (animation): animation is CSSTransition =>
          animation instanceof CSSTransition &&
          animation.playState === 'running' &&
          /^(box-shadow|outline(?:-|$))/.test(animation.transitionProperty)
      )
      .map((animation) => animation.transitionProperty);
    const durationInMs = (duration: string) =>
      duration.endsWith('ms') ? Number.parseFloat(duration) : Number.parseFloat(duration) * 1000;
    const cornerStyle = getComputedStyle(element, '::before');
    const animationNames = cornerStyle.animationName.split(',').map((name) => name.trim());
    const animationDurations = cornerStyle.animationDuration
      .split(',')
      .map((duration) => durationInMs(duration.trim()));
    const corners = {
      runningAnimations: element
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            animation.effect instanceof KeyframeEffect &&
            animation.effect.pseudoElement === '::before'
        ).length,
      hasNonZeroTransitionDuration: cornerStyle.transitionDuration
        .split(',')
        .some((duration) => durationInMs(duration.trim()) !== 0),
      hasNonZeroAnimationDuration:
        animationNames.some((name) => name !== 'none') &&
        animationDurations.some((duration) => duration !== 0),
    };

    return {
      runningTransitions,
      transitionProperties: computed.transitionProperty
        .split(',')
        .map((property) => property.trim()),
      corners,
    };
  });

  expect(result.runningTransitions).toEqual([]);
  expect(result.transitionProperties).not.toContain('all');
  expect(result.transitionProperties).not.toContain('box-shadow');
  expect(result.transitionProperties.some((property) => property.startsWith('outline'))).toBe(
    false
  );
  expect(result.corners.runningAnimations).toBe(0);
  expect(result.corners.hasNonZeroTransitionDuration).toBe(false);
  expect(result.corners.hasNonZeroAnimationDuration).toBe(false);
  // All four corners come from the one pseudo-element that was just checked.
  expect((await readCorners(trigger)).bars).toHaveLength(8);
}

async function expectFocusRingNotClipped(trigger: Locator) {
  const geometry = await trigger.evaluate((element) => {
    const computed = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const outlineExtent =
      computed.outlineStyle !== 'none' && computed.outlineColor !== 'transparent'
        ? Math.max(0, parseFloat(computed.outlineWidth) + parseFloat(computed.outlineOffset))
        : 0;
    const shadowExtent = computed.boxShadow
      .split(/,(?![^()]*\))/)
      .filter((layer) => !layer.includes('inset') && !layer.startsWith('rgba(0, 0, 0, 0)'))
      .map((layer) => {
        const lengths = layer.match(/-?\d*\.?\d+px/g)?.map(Number.parseFloat) ?? [];
        const [x = 0, y = 0, blur = 0, spread = 0] = lengths;
        return Math.max(Math.abs(x) + blur + spread, Math.abs(y) + blur + spread, 0);
      });
    const extent = Math.max(0, outlineExtent, ...shadowExtent);
    const clippingAreas: Array<{
      left: number;
      top: number;
      right: number;
      bottom: number;
      clipsX: boolean;
      clipsY: boolean;
    }> = [];

    for (let ancestor = element.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor);
      const clipsX = /hidden|clip|auto|scroll/.test(style.overflowX);
      const clipsY = /hidden|clip|auto|scroll/.test(style.overflowY);
      if (!clipsX && !clipsY) continue;
      const bounds = ancestor.getBoundingClientRect();
      clippingAreas.push({
        left: bounds.left + ancestor.clientLeft,
        top: bounds.top + ancestor.clientTop,
        right: bounds.left + ancestor.clientLeft + ancestor.clientWidth,
        bottom: bounds.top + ancestor.clientTop + ancestor.clientHeight,
        clipsX,
        clipsY,
      });
    }

    clippingAreas.push({
      left: 0,
      top: 0,
      right: innerWidth,
      bottom: innerHeight,
      clipsX: true,
      clipsY: true,
    });

    return {
      clippingAreas,
      ringBox: {
        left: rect.left - extent,
        top: rect.top - extent,
        right: rect.right + extent,
        bottom: rect.bottom + extent,
      },
    };
  });
  const cornerBoxes = await cornerSquares(trigger);

  for (const area of geometry.clippingAreas) {
    if (area.clipsX) {
      expect(geometry.ringBox.left).toBeGreaterThanOrEqual(area.left);
      expect(geometry.ringBox.right).toBeLessThanOrEqual(area.right);
    }
    if (area.clipsY) {
      expect(geometry.ringBox.top).toBeGreaterThanOrEqual(area.top);
      expect(geometry.ringBox.bottom).toBeLessThanOrEqual(area.bottom);
    }
    for (const corner of cornerBoxes) {
      if (area.clipsX) {
        expect(corner.left).toBeGreaterThanOrEqual(area.left);
        expect(corner.right).toBeLessThanOrEqual(area.right);
      }
      if (area.clipsY) {
        expect(corner.top).toBeGreaterThanOrEqual(area.top);
        expect(corner.bottom).toBeLessThanOrEqual(area.bottom);
      }
    }
  }
}

for (const route of routes) {
  for (const theme of ['light', 'dark'] as const) {
    test(`FAQ accordion at ${route.path} shows ${theme} viewfinder focus corners and keeps keyboard behavior`, async ({
      page,
    }) => {
      const { trigger } = await loadFaq(page, route.path, theme);
      await expect(trigger).not.toBeFocused();
      await expectNoFullFocusFrame(trigger);
      await expectViewfinderCorners(trigger, false);
      await tabToTrigger(page, trigger);
      await expectNoFullFocusFrame(trigger);
      await expectViewfinderCorners(trigger, true);
      await expectNoFocusRingTransition(trigger);
      await expectFocusRingNotClipped(trigger);

      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(trigger).toBeFocused();
      await expectNoFullFocusFrame(trigger);
      await expectViewfinderCorners(trigger, true);
      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(trigger).toBeFocused();
      await expectNoFullFocusFrame(trigger);
      await expectViewfinderCorners(trigger, true);

      await trigger.evaluate((element) => element.blur());
      await expect(trigger).not.toBeFocused();
      await expectViewfinderCorners(trigger, false);
      await trigger.click();
      await expect(trigger).toBeFocused();
      await expect
        .poll(() => trigger.evaluate((element) => element.matches(':focus-visible')))
        .toBe(false);
      await expectNoFullFocusFrame(trigger);
      await expectViewfinderCorners(trigger, false);
    });

    test(`FAQ accordion at ${route.path} in ${theme} mode uses the forced-colors focus outline`, async ({
      page,
    }) => {
      const { trigger } = await loadFaq(page, route.path, theme);
      await page.emulateMedia({ forcedColors: 'active' });
      expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
      await tabToTrigger(page, trigger);
      // One pseudo-element carries all four corners, and forced colors removes it.
      expect(
        await trigger.evaluate((element) => getComputedStyle(element, '::before').display)
      ).toBe('none');

      const styles = await trigger.evaluate((element) => {
        const computed = getComputedStyle(element);
        const probe = document.createElement('span');
        probe.style.color = 'Highlight';
        document.body.append(probe);
        const highlight = getComputedStyle(probe).color;
        probe.remove();
        return {
          outlineStyle: computed.outlineStyle,
          outlineWidth: computed.outlineWidth,
          outlineColor: computed.outlineColor,
          highlight,
        };
      });

      expect(styles.outlineStyle).toBe('solid');
      expect(styles.outlineWidth).toBe('3px');
      expect(styles.outlineColor).toBe(styles.highlight);
      await expectNoVisibleBoxShadow(trigger);
      await expectFocusRingNotClipped(trigger);
    });

    test(`FAQ accordion at ${route.path} in ${theme} mode keeps focus corners at least 1px off the open answer text`, async ({
      page,
    }) => {
      const { trigger } = await loadFaq(page, route.path, theme);
      await tabToTrigger(page, trigger);
      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(trigger).toBeFocused();
      const panel = page.locator('#questions [data-slot="accordion-content"]').first();
      await expect(panel).toBeVisible();
      await expect
        .poll(() =>
          panel.evaluate(
            (element) =>
              element.getAnimations({ subtree: true }).length === 0 &&
              element.getBoundingClientRect().height > 0
          )
        )
        .toBe(true);

      const textBoxes = await trigger.evaluate((element) => {
        const panelElement = element
          .closest('[data-slot="accordion-item"]')!
          .querySelector('[data-slot="accordion-content"]')!;
        const boxes: { left: number; top: number; right: number; bottom: number }[] = [];
        const walker = document.createTreeWalker(panelElement, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          boxes.push(
            ...[...range.getClientRects()]
              .filter((box) => box.width > 0)
              .map(({ left, top, right, bottom }) => ({ left, top, right, bottom }))
          );
        }
        return boxes;
      });
      const corners = await cornerSquares(trigger);
      const overlaps = {
        textCount: textBoxes.length,
        cornerCount: corners.length,
        hits: corners.flatMap(
          (corner) =>
            textBoxes.filter(
              (box) =>
                corner.left < box.right + 1 &&
                corner.right > box.left - 1 &&
                corner.top < box.bottom + 1 &&
                corner.bottom > box.top - 1
            ).length
        ),
      };

      expect(overlaps.textCount).toBeGreaterThan(0);
      expect(overlaps.cornerCount).toBe(4);
      expect(overlaps.hits.filter((hit) => hit > 0)).toEqual([]);
    });

    test(`FAQ accordion at ${route.path} in ${theme} mode has no tagged axe violations while open and focused`, async ({
      page,
    }) => {
      const { trigger } = await loadFaq(page, route.path, theme);
      await tabToTrigger(page, trigger);
      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(trigger).toBeFocused();
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(results.violations, `Axe found tagged violations at ${route.path}`).toHaveLength(0);
    });
  }
}
