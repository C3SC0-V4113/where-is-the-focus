import { expect, test, type Locator, type Page } from '@playwright/test';

async function loadSwitch(page: Page, theme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(
    (value: 'light' | 'dark') => localStorage.setItem('foco-theme', value),
    theme
  );
  await page.goto('/');
  const lab = page.locator('#lab-scroll-padding');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
  const control = lab.getByRole('switch', { name: 'Aplicar scroll-padding', exact: true });
  await expect(control).toBeVisible();
  await expect(control).toHaveAttribute('aria-checked', 'false');
  return control;
}

async function focusWithTab(page: Page, target: Locator) {
  const focusable = page.locator(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const count = await focusable.count();
  for (let index = 0; index <= count; index += 1) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((element) => document.activeElement === element)) return;
  }

  throw new Error('Tab did not focus the Lab 3 switch root.');
}

async function readGlobalRing(element: Locator) {
  return element.evaluate((node) => {
    const computed = getComputedStyle(node);
    const root = getComputedStyle(document.documentElement);
    const resolveToken = (token: string) => {
      const probe = document.createElement('span');
      probe.style.color = root.getPropertyValue(token).trim();
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
    const backgroundColor = resolveToken('--background');
    const ringColor = resolveToken('--ring');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');
    const luminance = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const channels = Array.from(context.getImageData(0, 0, 1, 1).data)
        .slice(0, 3)
        .map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
      return (
        0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0)
      );
    };
    const backgroundLuminance = luminance(backgroundColor);
    const ringLuminance = luminance(ringColor);
    const runningRingTransitions = node
      .getAnimations()
      .filter(
        (animation): animation is CSSTransition =>
          animation instanceof CSSTransition &&
          animation.playState === 'running' &&
          /^(box-shadow|outline(?:-|$))/.test(animation.transitionProperty)
      )
      .map((animation) => animation.transitionProperty);

    return {
      outlineStyle: computed.outlineStyle,
      outlineWidth: computed.outlineWidth,
      outlineColor: computed.outlineColor,
      outlineOffset: computed.outlineOffset,
      boxShadow: computed.boxShadow,
      backgroundColor,
      ringColor,
      contrastRatio:
        (Math.max(backgroundLuminance, ringLuminance) + 0.05) /
        (Math.min(backgroundLuminance, ringLuminance) + 0.05),
      runningRingTransitions,
      transitionProperties: computed.transitionProperty
        .split(',')
        .map((property) => property.trim()),
    };
  });
}

async function expectGlobalRing(element: Locator) {
  const styles = await readGlobalRing(element);
  expect(styles.outlineStyle).toBe('solid');
  expect(styles.outlineWidth).toBe('2px');
  expect(styles.outlineColor).toBe('rgba(0, 0, 0, 0)');
  expect(styles.outlineOffset).toBe('2px');
  expect(styles.boxShadow).toBe(
    `${styles.backgroundColor} 0px 0px 0px 2px, ${styles.ringColor} 0px 0px 0px 5px`
  );
  expect(styles.contrastRatio).toBeGreaterThanOrEqual(3);
  expect(styles.runningRingTransitions).toEqual([]);
  expect(styles.transitionProperties).not.toContain('all');
  expect(styles.transitionProperties).not.toContain('box-shadow');
  expect(styles.transitionProperties.some((property) => property.startsWith('outline'))).toBe(
    false
  );
}

async function readForcedColorsState(element: Locator) {
  return element.evaluate((node) => {
    const root = getComputedStyle(node);
    const trackRect = node.getBoundingClientRect();
    const thumb = node.querySelector('[data-slot="switch-thumb"]');
    if (!thumb) throw new Error('Switch thumb is unavailable.');
    const thumbStyle = getComputedStyle(thumb);
    const thumbRect = thumb.getBoundingClientRect();
    const probe = document.createElement('span');
    const systemColor = (value: string) => {
      probe.style.color = value;
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
    return {
      outlineStyle: root.outlineStyle,
      outlineWidth: root.outlineWidth,
      outlineColor: root.outlineColor,
      boxShadow: root.boxShadow,
      highlight: systemColor('Highlight'),
      highlightText: systemColor('HighlightText'),
      buttonFace: systemColor('ButtonFace'),
      buttonText: systemColor('ButtonText'),
      trackBackground: root.backgroundColor,
      trackBorder: root.borderColor,
      thumbBackground: thumbStyle.backgroundColor,
      thumbTranslate: thumbStyle.translate,
      thumbCenterRatio: (thumbRect.left + thumbRect.width / 2 - trackRect.left) / trackRect.width,
      thumbWidth: thumbRect.width,
      thumbHeight: thumbRect.height,
    };
  });
}

// The thumb moves and the track changes color in separate transitions, and turning on forced
// colors starts one too. Reading a color before they end gives one that belongs to no state.
async function expectSwitchTransitionsToFinish(element: Locator) {
  await expect
    .poll(() =>
      element.evaluate((node) =>
        node
          .getAnimations({ subtree: true })
          .some(
            (animation) => animation instanceof CSSTransition && animation.playState === 'running'
          )
      )
    )
    .toBe(false);
}

for (const theme of ['light', 'dark'] as const) {
  test(`Lab 3 switch has the global focus ring immediately in ${theme} mode`, async ({ page }) => {
    const control = await loadSwitch(page, theme);
    await focusWithTab(page, control);
    const actualFocus = await control.evaluate((root) => document.activeElement === root);
    expect(actualFocus, 'Base UI switch root should receive keyboard focus').toBe(true);
    await expect(control).toBeFocused();
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await expectGlobalRing(control);
  });
}

test('Lab 3 switch click does not show the keyboard focus ring', async ({ page }) => {
  const control = await loadSwitch(page);
  await control.click();
  await expect(control).toBeFocused();
  await expect(control).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => control.evaluate((node) => node.matches(':focus-visible'))).toBe(false);
  await expect(control).toHaveCSS('box-shadow', 'none');
});

for (const theme of ['light', 'dark'] as const) {
  test(`Lab 3 switch keeps a system outline and distinguishes states in forced colors with ${theme} theme`, async ({
    page,
  }) => {
    const control = await loadSwitch(page, theme);
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    await focusWithTab(page, control);
    await expect(control).toBeFocused();

    await expectSwitchTransitionsToFinish(control);
    const unchecked = await readForcedColorsState(control);
    expect(unchecked.outlineStyle).toBe('solid');
    expect(unchecked.outlineWidth).toBe('3px');
    expect(unchecked.outlineColor).toBe(unchecked.highlight);
    expect(unchecked.boxShadow).toBe('none');
    expect(unchecked.trackBackground).toBe(unchecked.buttonFace);
    expect(unchecked.trackBorder).toBe(unchecked.buttonText);
    expect(unchecked.thumbBackground).toBe(unchecked.buttonText);
    expect(unchecked.thumbBackground).not.toBe(unchecked.trackBackground);
    expect(unchecked.thumbCenterRatio).toBeLessThan(0.4);
    expect(unchecked.thumbWidth).toBeGreaterThan(0);
    expect(unchecked.thumbHeight).toBeGreaterThan(0);
    expect(unchecked.thumbTranslate).not.toBe('none');

    await control.press('Space');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await expect
      .poll(() => readForcedColorsState(control).then(({ thumbCenterRatio }) => thumbCenterRatio))
      .toBeGreaterThan(0.6);
    await expectSwitchTransitionsToFinish(control);
    const checked = await readForcedColorsState(control);
    expect(checked.outlineStyle).toBe('solid');
    expect(checked.outlineWidth).toBe('3px');
    expect(checked.outlineColor).toBe(checked.highlight);
    expect(checked.boxShadow).toBe('none');
    expect(checked.trackBackground).toBe(checked.highlight);
    expect(checked.trackBorder).toBe(checked.highlight);
    expect(checked.thumbBackground).toBe(checked.highlightText);
    expect(checked.thumbBackground).not.toBe(checked.trackBackground);
    expect(checked.thumbCenterRatio).toBeGreaterThan(0.6);
    expect(checked.thumbWidth).toBeGreaterThan(0);
    expect(checked.thumbHeight).toBeGreaterThan(0);
    expect(checked.thumbTranslate).not.toBe('none');

    await control.press('Space');
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await expect
      .poll(() => readForcedColorsState(control).then(({ thumbCenterRatio }) => thumbCenterRatio))
      .toBeLessThan(0.4);
    await expectSwitchTransitionsToFinish(control);
    const returned = await readForcedColorsState(control);
    expect(returned.thumbCenterRatio).toBeLessThan(0.4);
    expect(returned.thumbWidth).toBeGreaterThan(0);
    expect(returned.thumbHeight).toBeGreaterThan(0);
  });
}

test('Lab 3 switch keeps its global ring inside a field-label group', async ({ page }) => {
  const control = await loadSwitch(page);
  await control.evaluate((root) => root.parentElement?.classList.add('group/field-label'));
  await focusWithTab(page, control);
  await expect(control).toBeFocused();
  await expectGlobalRing(control);
});
