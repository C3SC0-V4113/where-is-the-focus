import { expect, test, type Locator, type Page } from '@playwright/test';

type Theme = 'light' | 'dark';

async function loadLab(
  page: Page,
  { theme = 'light', forcedColors }: { theme?: Theme; forcedColors?: 'active' } = {}
) {
  await page.emulateMedia({ colorScheme: theme, forcedColors });
  await page.addInitScript((value: Theme) => localStorage.setItem('foco-theme', value), theme);
  await page.goto('/');
  const lab = page.locator('#lab-ring');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab.locator('[data-slot=lab-title]')).toHaveText('Laboratorio 2');
  await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
  return lab;
}

async function focusWithTab(page: Page, target: Locator) {
  const focusable = page.locator(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const count = await focusable.count();
  for (let index = 0; index <= count; index += 1) {
    await page.keyboard.press('Tab');
    if (
      await target.evaluate((element) => {
        const active = document.activeElement;
        return active === element || (active !== null && element.contains(active));
      })
    ) {
      return;
    }
  }

  throw new Error('Tab did not reach the requested Lab 2 control.');
}

async function expectGlobalFocusRing(element: Locator) {
  const styles = await element.evaluate(async (node) => {
    await Promise.all(node.getAnimations().map((animation) => animation.finished));
    const computed = getComputedStyle(node);
    const root = getComputedStyle(document.documentElement);
    const resolveColor = (token: string) => {
      const probe = document.createElement('span');
      probe.style.color = root.getPropertyValue(token).trim();
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
    const backgroundColor = resolveColor('--background');
    const ringColor = resolveColor('--ring');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');
    const channels = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    };
    const luminance = (color: string) => {
      const rgb = channels(color)
        .slice(0, 3)
        .map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * (rgb[0] ?? 0) + 0.7152 * (rgb[1] ?? 0) + 0.0722 * (rgb[2] ?? 0);
    };
    const backgroundLuminance = luminance(backgroundColor);
    const ringLuminance = luminance(ringColor);
    return {
      outlineStyle: computed.outlineStyle,
      outlineWidth: computed.outlineWidth,
      outlineColor: computed.outlineColor,
      outlineOffset: computed.outlineOffset,
      boxShadow: computed.boxShadow,
      backgroundColor,
      ringColor,
      backgroundAlpha: channels(backgroundColor)[3],
      ringAlpha: channels(ringColor)[3],
      contrastRatio:
        (Math.max(backgroundLuminance, ringLuminance) + 0.05) /
        (Math.min(backgroundLuminance, ringLuminance) + 0.05),
    };
  });

  expect(styles.outlineStyle).toBe('solid');
  expect(styles.outlineWidth).toBe('2px');
  expect(styles.outlineColor).toBe('rgba(0, 0, 0, 0)');
  expect(styles.outlineOffset).toBe('2px');
  expect(styles.backgroundAlpha).toBe(255);
  expect(styles.ringAlpha).toBe(255);
  expect(styles.contrastRatio).toBeGreaterThanOrEqual(3);

  const layers = styles.boxShadow.split(/,(?![^()]*\))/).map((layer) => layer.trim());
  expect(layers).toHaveLength(2);
  expect(layers[0]).toContain(styles.backgroundColor);
  expect(layers[0]).toMatch(/0px 0px 0px 2px/);
  expect(layers[1]).toContain(styles.ringColor);
  expect(layers[1]).toMatch(/0px 0px 0px 5px/);
}

async function expectForcedColorsRing(element: Locator) {
  const styles = await element.evaluate((node) => {
    const computed = getComputedStyle(node);
    const probe = document.createElement('span');
    probe.style.color = 'Highlight';
    document.body.append(probe);
    const highlight = getComputedStyle(probe).color;
    probe.remove();
    return {
      outlineStyle: computed.outlineStyle,
      outlineWidth: computed.outlineWidth,
      outlineColor: computed.outlineColor,
      boxShadow: computed.boxShadow,
      highlight,
    };
  });

  expect(styles.outlineStyle).toBe('solid');
  expect(styles.outlineWidth).toBe('3px');
  expect(styles.outlineColor).toBe(styles.highlight);
  expect(styles.boxShadow).toBe('none');
}

for (const theme of ['light', 'dark'] as const) {
  test(`Lab 2 radio uses the global keyboard ring in ${theme} mode`, async ({ page }) => {
    const lab = await loadLab(page, { theme });
    const radio = lab.getByRole('radio', { name: 'Sólido', exact: true });
    await focusWithTab(page, radio);
    await expect(radio).toBeFocused();
    await expect.poll(() => radio.evaluate((node) => node.matches(':focus-visible'))).toBe(true);
    await expectGlobalFocusRing(radio);
  });

  test(`Lab 2 slider uses the global keyboard ring in ${theme} mode`, async ({ page }) => {
    const lab = await loadLab(page, { theme });
    const thumb = lab
      .locator('[data-lab-ring-range]')
      .first()
      .locator('[data-slot="slider-thumb"]');
    const rangeInput = thumb.locator('input[type="range"]');
    await expect(rangeInput).toHaveCount(1);
    await focusWithTab(page, thumb);
    await expect(rangeInput).toBeFocused();
    await expect
      .poll(() => rangeInput.evaluate((node) => node.matches(':focus-visible')))
      .toBe(true);
    await expectGlobalFocusRing(thumb);
  });
}

test('Lab 2 slider hover, press and click do not simulate the focus ring', async ({ page }) => {
  const lab = await loadLab(page);
  const thumb = lab.locator('[data-lab-ring-range]').first().locator('[data-slot="slider-thumb"]');
  await thumb.hover();
  await expect(thumb).toHaveCSS('box-shadow', 'none');
  await page.mouse.down();
  await expect(thumb).toHaveCSS('box-shadow', 'none');
  await page.mouse.up();
  await thumb.click();
  await expect(thumb).toHaveCSS('box-shadow', 'none');
});

test('Lab 2 slider focus ring appears without a box-shadow or outline transition', async ({
  page,
}) => {
  const lab = await loadLab(page);
  const thumb = lab.locator('[data-lab-ring-range]').first().locator('[data-slot="slider-thumb"]');
  const rangeInput = thumb.locator('input[type="range"]');
  await focusWithTab(page, thumb);

  const result = await thumb.evaluate((element) => ({
    runningRingTransitions: element
      .getAnimations()
      .filter(
        (animation): animation is CSSTransition =>
          animation instanceof CSSTransition &&
          animation.playState === 'running' &&
          /^(box-shadow|outline(?:-|$))/.test(animation.transitionProperty)
      )
      .map((animation) => animation.transitionProperty),
    transitionProperties: getComputedStyle(element)
      .transitionProperty.split(',')
      .map((property) => property.trim()),
  }));

  await expect(rangeInput).toBeFocused();
  await expect
    .poll(() => rangeInput.evaluate((element) => element.matches(':focus-visible')))
    .toBe(true);
  expect(result.runningRingTransitions).toEqual([]);
  expect(result.transitionProperties).not.toContain('all');
  expect(result.transitionProperties).not.toContain('box-shadow');
  expect(result.transitionProperties.some((property) => property.startsWith('outline'))).toBe(
    false
  );
});

test('Lab 2 radio click does not simulate the focus ring', async ({ page }) => {
  const lab = await loadLab(page);
  const radio = lab.getByRole('radio', { name: 'Sólido', exact: true });
  await radio.click();
  await expect(radio).toBeFocused();
  await expect.poll(() => radio.evaluate((node) => node.matches(':focus-visible'))).toBe(false);
  await expect(radio).toHaveCSS('box-shadow', 'none');
});

test('Lab 2 radio preserves the system outline in forced colors', async ({ page }) => {
  const lab = await loadLab(page, { forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);

  const radio = lab.getByRole('radio', { name: 'Sólido', exact: true });
  await focusWithTab(page, radio);
  await expect(radio).toBeFocused();
  await expectForcedColorsRing(radio);
});

async function markInvalidRadioState(lab: Locator) {
  const selectedRadio = lab.getByRole('radio', { name: 'Sólido', exact: true });
  const uncheckedRadio = lab.getByRole('radio', { name: 'Discontinuo', exact: true });

  // The product page has no invalid radio state; expose it on real Lab 2 radios for this check.
  await Promise.all(
    [selectedRadio, uncheckedRadio].map((radio) =>
      radio.evaluate((element) => element.setAttribute('aria-invalid', 'true'))
    )
  );
  return { selectedRadio, uncheckedRadio };
}

for (const theme of ['light', 'dark'] as const) {
  test(`Lab 2 invalid radio keeps the keyboard focus ring in ${theme}`, async ({ page }) => {
    const lab = await loadLab(page, { theme });
    const { selectedRadio, uncheckedRadio } = await markInvalidRadioState(lab);
    const errorBorder = await uncheckedRadio.evaluate((element) => {
      element.removeAttribute('aria-invalid');
      const normal = getComputedStyle(element).borderColor;
      element.setAttribute('aria-invalid', 'true');
      return { normal, invalid: getComputedStyle(element).borderColor };
    });
    expect(errorBorder.invalid).not.toBe(errorBorder.normal);

    const selectedBorderBeforeFocus = await selectedRadio.evaluate(
      (element) => getComputedStyle(element).borderColor
    );
    await focusWithTab(page, selectedRadio);
    await expect(selectedRadio).toBeFocused();
    await expect
      .poll(() => selectedRadio.evaluate((node) => node.matches(':focus-visible')))
      .toBe(true);
    await expect(selectedRadio).toHaveCSS('border-color', selectedBorderBeforeFocus);
    await expect(uncheckedRadio).toHaveCSS('border-color', errorBorder.invalid);
    await expectGlobalFocusRing(selectedRadio);
  });
}

test('Lab 2 invalid radio keeps the keyboard focus ring in forced colors', async ({ page }) => {
  const lab = await loadLab(page, { forcedColors: 'active' });
  const { selectedRadio } = await markInvalidRadioState(lab);
  await focusWithTab(page, selectedRadio);
  await expect(selectedRadio).toBeFocused();
  await expect
    .poll(() => selectedRadio.evaluate((node) => node.matches(':focus-visible')))
    .toBe(true);
  await expectForcedColorsRing(selectedRadio);
});

test('Lab 2 slider preserves the system outline in forced colors', async ({ page }) => {
  const lab = await loadLab(page, { forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const thumb = lab.locator('[data-lab-ring-range]').first().locator('[data-slot="slider-thumb"]');
  const rangeInput = thumb.locator('input[type="range"]');
  await focusWithTab(page, thumb);
  await expect(rangeInput).toBeFocused();
  await expectForcedColorsRing(thumb);
});

for (const theme of ['light', 'dark'] as const) {
  test(`dims the disabled color radios and their labels in the ${theme} theme`, async ({
    page,
  }) => {
    const lab = await loadLab(page, { theme });
    const styles = lab.getByRole('radiogroup').first();
    const colors = lab.getByRole('radiogroup').nth(1);
    const parts = [colors.getByRole('radio'), colors.locator('[data-slot=label]')];

    const expectAll = async (opacity: string, cursors: string[]) => {
      for (const part of parts) {
        await expect(part).toHaveCount(4);
        for (const element of await part.all()) {
          await expect(element).toHaveCSS('opacity', opacity);
          const cursor = await element.evaluate((node) => getComputedStyle(node).cursor);
          expect(cursors).toContain(cursor);
        }
      }
    };

    const enabled = ['auto', 'default', 'pointer'];
    await expectAll('1', enabled);
    await styles.getByRole('radio').last().click();
    await expect(colors.locator('[role=radio][data-disabled]')).toHaveCount(4);
    await expectAll('0.5', ['not-allowed']);
    await expect(styles.locator('[data-slot=label]').first()).toHaveCSS('opacity', '1');
    await styles.getByRole('radio').first().click();
    await expectAll('1', enabled);
  });
}
