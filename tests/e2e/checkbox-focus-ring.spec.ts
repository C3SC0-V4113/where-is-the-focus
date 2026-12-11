import { expect, test, type Locator, type Page } from '@playwright/test';

const firstItem = 'Recorrí la página entera con Tab y siempre supe dónde estaba.';

async function loadCheckbox(page: Page, theme: 'light' | 'dark' = 'light') {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(
    (value: 'light' | 'dark') => localStorage.setItem('foco-theme', value),
    theme
  );
  await page.goto('/');
  const lab = page.locator('#lab-checklist');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
  const control = lab.getByRole('checkbox', { name: firstItem, exact: true });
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

  throw new Error('Tab did not focus the checklist checkbox root.');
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
    const icon = node.querySelector('[data-slot="checkbox-indicator"]');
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
      background: root.backgroundColor,
      border: root.borderColor,
      iconColor: icon ? getComputedStyle(icon).color : null,
    };
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`checklist checkbox has the global focus ring immediately in ${theme} mode`, async ({
    page,
  }) => {
    const control = await loadCheckbox(page, theme);
    await focusWithTab(page, control);
    const actualFocus = await control.evaluate((root) => document.activeElement === root);
    expect(actualFocus, 'Base UI checkbox root should receive keyboard focus').toBe(true);
    await expectGlobalRing(control);

    await control.press('Space');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await expectGlobalRing(control);
  });
}

test('checklist checkbox does not show the keyboard focus ring on click', async ({ page }) => {
  const lab = page.locator('#lab-checklist');
  const control = await loadCheckbox(page);
  await control.click();
  await expect(control).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => control.evaluate((node) => node.matches(':focus-visible'))).toBe(false);
  await expect(control).toHaveCSS('box-shadow', 'none');

  await lab.getByText(firstItem, { exact: true }).click();
  await expect(control).toHaveAttribute('aria-checked', 'false');
  await expect(control).toHaveCSS('box-shadow', 'none');
});

for (const theme of ['light', 'dark'] as const) {
  test(`checklist checkbox keeps a system outline and distinguishes states in forced colors with ${theme} theme`, async ({
    page,
  }) => {
    const control = await loadCheckbox(page, theme);
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    await focusWithTab(page, control);
    await expect(control).toBeFocused();

    const unchecked = await readForcedColorsState(control);
    expect(unchecked.outlineStyle).toBe('solid');
    expect(unchecked.outlineWidth).toBe('3px');
    expect(unchecked.outlineColor).toBe(unchecked.highlight);
    expect(unchecked.boxShadow).toBe('none');
    expect(unchecked.border).toBe(unchecked.buttonText);
    expect(unchecked.background).toBe(unchecked.buttonFace);

    await control.press('Space');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await expect
      .poll(() =>
        control.evaluate((node) =>
          node.getAnimations().some((animation) => animation.playState === 'running')
        )
      )
      .toBe(false);
    const checked = await readForcedColorsState(control);
    expect(checked.outlineStyle).toBe('solid');
    expect(checked.outlineWidth).toBe('3px');
    expect(checked.outlineColor).toBe(checked.highlight);
    expect(checked.boxShadow).toBe('none');
    expect(checked.background).toBe(checked.highlight);
    expect(checked.border).toBe(checked.highlight);
    expect(checked.iconColor).toBe(checked.highlightText);
    expect(checked.background).not.toBe(unchecked.background);
  });
}

test('checklist checkbox keeps its global ring inside a field-label group', async ({ page }) => {
  const control = await loadCheckbox(page);
  await control.evaluate((root) => root.parentElement?.classList.add('group/field-label'));
  await focusWithTab(page, control);
  await expect(control).toBeFocused();
  await expectGlobalRing(control);
});

test('checklist checkbox keeps the invalid state from hiding the focus ring', async ({ page }) => {
  const control = await loadCheckbox(page);
  await control.evaluate((root) => root.setAttribute('aria-invalid', 'true'));
  await focusWithTab(page, control);
  await expect(control).toHaveAttribute('aria-invalid', 'true');
  await expectGlobalRing(control);
});
