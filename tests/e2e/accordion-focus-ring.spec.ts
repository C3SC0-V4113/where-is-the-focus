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

async function expectViewfinderCorners(trigger: Locator, visible: boolean) {
  const result = await trigger.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const probe = document.createElement('span');
    probe.style.color = getComputedStyle(document.documentElement)
      .getPropertyValue('--brand-text')
      .trim();
    document.body.append(probe);
    const brandText = getComputedStyle(probe).color;
    probe.style.backgroundImage = 'linear-gradient(var(--brand-text) 0 0)';
    const expectedGradient = getComputedStyle(probe).backgroundImage;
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
    const effectiveBackground = (element: Element) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = '#fff';
      context.fillRect(0, 0, 1, 1);
      const backgrounds: string[] = [];
      for (let node = element.parentElement; node; node = node.parentElement) {
        backgrounds.push(getComputedStyle(node).backgroundColor);
      }
      backgrounds.reverse().forEach((color) => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      });
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      return `rgb(${red} ${green} ${blue})`;
    };
    const pseudo = getComputedStyle(element, '::before');
    const background = effectiveBackground(element);
    const boundsOf = (style: CSSStyleDeclaration) => ({
      top: style.top,
      right: style.right,
      bottom: style.bottom,
      left: style.left,
    });
    return {
      expectedGradient,
      pseudo: {
        content: pseudo.content,
        opacity: Number(pseudo.opacity),
        position: pseudo.position,
        display: pseudo.display,
        pointerEvents: pseudo.pointerEvents,
        width: Number.parseFloat(pseudo.width),
        height: Number.parseFloat(pseudo.height),
        offsets: boundsOf(pseudo),
        backgroundSize: pseudo.backgroundSize,
        // Browsers disagree on keyword or percentage notation, so compare as percentages.
        backgroundPosition: pseudo.backgroundPosition
          .split(', ')
          .map((position) =>
            position
              .replaceAll('left', '0%')
              .replaceAll('top', '0%')
              .replaceAll('right', '100%')
              .replaceAll('bottom', '100%')
          ),
        gradientCount: pseudo.backgroundImage.match(/linear-gradient\(/g)?.length ?? 0,
        backgroundImage: pseudo.backgroundImage,
        contrast:
          (Math.max(luminance(brandText), luminance(background)) + 0.05) /
          (Math.min(luminance(brandText), luminance(background)) + 0.05),
      },
      trigger: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: element.clientWidth,
        height: element.clientHeight,
      },
    };
  });

  await expect(trigger.locator('[data-slot="accordion-focus-corner"]')).toHaveCount(0);
  // The four corners are one decorative ::before: eight 18px by 3px and 3px by 18px strips.
  expect(result.pseudo.content).toBe('""');
  expect(result.pseudo.position).toBe('absolute');
  expect(result.pseudo.pointerEvents).toBe('none');
  expect(result.pseudo.opacity).toBe(visible ? 1 : 0);
  expect(result.pseudo.offsets).toEqual({
    top: '-8px',
    right: '-8px',
    bottom: '-8px',
    left: '-8px',
  });
  // Absolute boxes are laid out against the padding box, as the old corner spans were.
  expect(Math.round(result.pseudo.width)).toBe(result.trigger.width + 16);
  expect(Math.round(result.pseudo.height)).toBe(result.trigger.height + 16);
  expect(result.pseudo.gradientCount).toBe(8);
  expect(result.pseudo.backgroundSize.split(', ')).toEqual([
    '18px 3px',
    '3px 18px',
    '18px 3px',
    '3px 18px',
    '18px 3px',
    '3px 18px',
    '18px 3px',
    '3px 18px',
  ]);
  // One strip pair per corner: top left, top right, bottom left, bottom right.
  expect(result.pseudo.backgroundPosition).toEqual([
    '0% 0%',
    '0% 0%',
    '100% 0%',
    '100% 0%',
    '0% 100%',
    '0% 100%',
    '100% 100%',
    '100% 100%',
  ]);
  expect(result.pseudo.backgroundImage).toBe(Array(8).fill(result.expectedGradient).join(', '));
  expect(result.pseudo.contrast).toBeGreaterThanOrEqual(3);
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
        .filter((animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement).length,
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
  expect(result.transitionProperties).toEqual(['none']);
  expect(result.transitionProperties).not.toContain('all');
  expect(result.transitionProperties).not.toContain('box-shadow');
  expect(result.transitionProperties.some((property) => property.startsWith('outline'))).toBe(
    false
  );
  expect(result.corners.runningAnimations).toBe(0);
  expect(result.corners.hasNonZeroTransitionDuration).toBe(false);
  expect(result.corners.hasNonZeroAnimationDuration).toBe(false);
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
    // The corners are the ::before box, 8px outside the trigger on every side.
    const paddingLeft = rect.left + element.clientLeft;
    const paddingTop = rect.top + element.clientTop;
    const cornerBoxes = [
      {
        left: paddingLeft - 8,
        top: paddingTop - 8,
        right: paddingLeft + element.clientWidth + 8,
        bottom: paddingTop + element.clientHeight + 8,
      },
    ];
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
      cornerBoxes,
    };
  });

  for (const area of geometry.clippingAreas) {
    if (area.clipsX) {
      expect(geometry.ringBox.left).toBeGreaterThanOrEqual(area.left);
      expect(geometry.ringBox.right).toBeLessThanOrEqual(area.right);
    }
    if (area.clipsY) {
      expect(geometry.ringBox.top).toBeGreaterThanOrEqual(area.top);
      expect(geometry.ringBox.bottom).toBeLessThanOrEqual(area.bottom);
    }
    for (const corner of geometry.cornerBoxes) {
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

      const overlaps = await trigger.evaluate((element) => {
        const panelElement = element
          .closest('[data-slot="accordion-item"]')!
          .querySelector('[data-slot="accordion-content"]')!;
        const textBoxes: DOMRect[] = [];
        const walker = document.createTreeWalker(panelElement, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          textBoxes.push(...[...range.getClientRects()].filter((box) => box.width > 0));
        }
        // The four 18px corner squares drawn by ::before, 8px outside the trigger.
        const triggerBox = element.getBoundingClientRect();
        const inner = {
          left: triggerBox.left + element.clientLeft,
          top: triggerBox.top + element.clientTop,
          right: triggerBox.left + element.clientLeft + element.clientWidth,
          bottom: triggerBox.top + element.clientTop + element.clientHeight,
        };
        const corners = [
          { left: inner.left - 8, top: inner.top - 8 },
          { left: inner.right + 8 - 18, top: inner.top - 8 },
          { left: inner.left - 8, top: inner.bottom + 8 - 18 },
          { left: inner.right + 8 - 18, top: inner.bottom + 8 - 18 },
        ].map(({ left, top }) => ({ left, top, right: left + 18, bottom: top + 18 }));
        return {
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
      });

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
