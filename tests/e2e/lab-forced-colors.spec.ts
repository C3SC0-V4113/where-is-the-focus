import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

import { contrastRatio } from '@/lib/focus/contrast';

import { splitShadowLayers, tabToButton } from './lab-tab-to-button';

const locales = [
  {
    route: '/',
    locale: 'es',
    title: 'Laboratorio 4',
    task: 'Recorre los tres botones. Activa la simulación y repite.',
    switch: 'Simular alto contraste',
    buttons: ['Solo sombra', 'Contorno transparente + sombra', 'Solo cambio de fondo'],
    initial: 'Aún no hay ningún botón con foco.',
    pass: 'Cumple',
    fail: 'No cumple',
    normal: ': fuera del modo de alto contraste se ve bien.',
    outline: ': el sistema pinta el contorno transparente.',
    missing: ': sin sombras ni fondos, el foco desaparece.',
    note: 'Es una aproximación. Para probarlo de verdad: DevTools de Chrome o Edge, panel Rendering, opción «Emulate CSS media feature forced-colors».',
  },
  {
    route: '/en/',
    locale: 'en',
    title: 'Lab 4',
    task: 'Move through the three buttons. Turn on the simulation and repeat.',
    switch: 'Simulate high contrast',
    buttons: ['Shadow only', 'Transparent outline + shadow', 'Background change only'],
    initial: 'No button has focus yet.',
    pass: 'Pass',
    fail: 'Fail',
    normal: ': outside high contrast mode it looks fine.',
    outline: ': the system paints the transparent outline.',
    missing: ': without shadows or backgrounds, focus disappears.',
    note: 'This is an approximation. To test it for real: Chrome or Edge DevTools, Rendering panel, “Emulate CSS media feature forced-colors”.',
  },
] as const;

async function loadLab(page: Page, locale: (typeof locales)[number], theme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((value) => localStorage.setItem('foco-theme', value), theme);
  await page.goto(locale.route);
  const section = page.locator('#obscured');
  const lab = section.locator('#lab-forced-colors');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toBeVisible();
  await expect(lab.locator('[data-slot=lab-title]')).toHaveText(locale.title);
  await expect(lab.locator('[data-slot=lab-task]')).toContainText(locale.task);
  await expect(lab.getByText(locale.note, { exact: true })).toHaveCount(1);
  await expect(lab.locator('astro-island[component-export="LabForcedColors"][ssr]')).toHaveCount(0);
  const legacyAttributes = await lab
    .locator('*')
    .evaluateAll((elements) =>
      elements
        .flatMap((element) => Array.from(element.attributes, ({ name }) => name))
        .filter((name) =>
          [
            'data-lab-hc-stage',
            'data-simulated',
            'data-lab-hc-example',
            'data-lab-hc-verdict',
          ].includes(name)
        )
    );
  expect(legacyAttributes).toEqual([]);
  const control = lab.getByRole('switch', { name: locale.switch, exact: true });
  await expect(control).toHaveAttribute('aria-checked', 'false');
  const buttons = locale.buttons.map((name) => lab.getByRole('button', { name, exact: true }));
  for (const button of buttons) await expect(button).toBeVisible();
  const status = lab.getByRole('status').filter({ hasText: /\S/ });
  await expect(status).toHaveText(locale.initial);
  return { section, lab, control, buttons, status };
}

async function readSimulationColors(button: Locator) {
  return button.evaluate((buttonNode) => {
    const node = buttonNode.parentElement;
    if (!node) throw new Error('Lab 4 stage is unavailable.');
    const colors = [
      getComputedStyle(node).backgroundColor,
      getComputedStyle(node).borderTopColor,
      getComputedStyle(buttonNode).backgroundColor,
      getComputedStyle(buttonNode).color,
      getComputedStyle(buttonNode).borderTopColor,
      getComputedStyle(buttonNode).boxShadow,
      getComputedStyle(buttonNode).outlineColor,
      getComputedStyle(document.documentElement).getPropertyValue('--brand'),
    ];
    const shadowProbe = document.createElement('span');
    shadowProbe.style.boxShadow = '0 0 0 3px var(--background), 0 0 0 6px var(--ring)';
    document.body.append(shadowProbe);
    const expectedBoxShadow = getComputedStyle(shadowProbe).boxShadow;
    shadowProbe.remove();
    const context = document.createElement('canvas').getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');
    const rgba = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    };
    return {
      stageBackground: rgba(colors[0]!),
      stageBorder: rgba(colors[1]!),
      buttonBackground: rgba(colors[2]!),
      buttonColor: rgba(colors[3]!),
      buttonBorder: rgba(colors[4]!),
      boxShadow: colors[5],
      expectedBoxShadow,
      outlineColor: rgba(colors[6]!),
      outlineStyle: getComputedStyle(buttonNode).outlineStyle,
      outlineWidth: getComputedStyle(buttonNode).outlineWidth,
      outlineOffset: getComputedStyle(buttonNode).outlineOffset,
      brandBackground: rgba(colors[7]!),
    };
  });
}

function hex(color: number[]) {
  return `#${color
    .slice(0, 3)
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

async function expectAnnouncement(
  status: Locator,
  locale: (typeof locales)[number],
  buttonIndex: number,
  simulated: boolean
) {
  const expectedState = !simulated || buttonIndex === 1 ? locale.pass : locale.fail;
  const expectedMessage = !simulated
    ? locale.normal
    : buttonIndex === 1
      ? locale.outline
      : locale.missing;
  await expect(
    status.getByText(`${expectedState === locale.pass ? '✓' : '✕'}${expectedState}`, {
      exact: true,
    })
  ).toHaveCount(1);
  await expect(status).toContainText(`«${locale.buttons[buttonIndex]}»`);
  await expect(status).toContainText(expectedMessage);
}

async function exerciseButtonResults(
  page: Page,
  locale: (typeof locales)[number],
  control: Locator,
  buttons: Locator[],
  status: Locator,
  theme: 'light' | 'dark'
) {
  for (const button of buttons) await expect(button).toHaveCount(1);

  await tabToButton(page, buttons[0]!, 'Tab did not reach a Lab 4 button.');
  for (let index = 0; index < buttons.length; index += 1) {
    await expectAnnouncement(status, locale, index, false);
    const appearance = await readSimulationColors(buttons[index]!);
    if (index < 2) {
      expect(splitShadowLayers(appearance.boxShadow)).toEqual(
        splitShadowLayers(appearance.expectedBoxShadow)
      );
    }
    if (index === 2) {
      expect(appearance.buttonBackground).toEqual(appearance.brandBackground);
      if (theme === 'dark')
        expect(
          contrastRatio(hex(appearance.buttonBackground), hex(appearance.buttonColor))
        ).toBeGreaterThanOrEqual(4.5);
    }
    if (index < buttons.length - 1) {
      await page.keyboard.press('Tab');
      await expect(buttons[index + 1]!).toBeFocused();
    }
  }

  await control.click();
  await expect(control).toHaveAttribute('aria-checked', 'true');
  await tabToButton(page, buttons[0]!, 'Tab did not reach a Lab 4 button.');
  for (let index = 0; index < buttons.length; index += 1) {
    const button = buttons[index]!;
    await expectAnnouncement(status, locale, index, true);
    const appearance = await readSimulationColors(button);
    expect(appearance.stageBackground).toEqual([0, 0, 0, 255]);
    expect(appearance.stageBorder).toEqual([255, 255, 255, 255]);
    expect(appearance.buttonBackground).toEqual([0, 0, 0, 255]);
    expect(appearance.buttonColor).toEqual([255, 255, 255, 255]);
    expect(appearance.buttonBorder).toEqual([255, 255, 255, 255]);
    expect(appearance.boxShadow).toBe('none');
    if (index === 1) expect(appearance.outlineColor).toEqual([51, 255, 255, 255]);
    if (index === 1) {
      expect(appearance.outlineStyle).toBe('solid');
      expect(appearance.outlineWidth).toBe('2px');
      expect(appearance.outlineOffset).toBe('2px');
    } else {
      expect(appearance.outlineStyle === 'none' || appearance.outlineWidth === '0px').toBe(true);
    }
    if (index < buttons.length - 1) {
      await page.keyboard.press('Tab');
      await expect(buttons[index + 1]!).toBeFocused();
    }
  }
}

for (const locale of locales) {
  test(`${locale.route} Lab 4 switch has its accessible name before hydration`, async ({
    page,
  }) => {
    await page.goto(locale.route);
    const lab = page.locator('#lab-forced-colors');
    await expect(lab.locator('astro-island[component-export="LabForcedColors"][ssr]')).toHaveCount(
      1
    );
    await expect(lab.getByRole('switch')).toHaveAccessibleName(locale.switch);
    await lab.scrollIntoViewIfNeeded();
    await expect(lab.locator('astro-island[component-export="LabForcedColors"][ssr]')).toHaveCount(
      0
    );
    const control = lab.getByRole('switch', { name: locale.switch, exact: true });
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await lab.getByText(locale.switch, { exact: true }).click();
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await lab.getByText(locale.switch, { exact: true }).click();
    await expect(control).toHaveAttribute('aria-checked', 'false');
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`${locale.route} Lab 4 announces results and verifies appearance in ${theme}`, async ({
      page,
    }) => {
      const { lab, control, buttons, status } = await loadLab(page, locale, theme);
      await expect(lab).toBeVisible();
      await exerciseButtonResults(page, locale, control, buttons, status, theme);
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`${locale.route} Lab 4 has no tagged axe violations in ${theme} theme`, async ({
      page,
    }) => {
      await loadLab(page, locale, theme);
      const results = await new AxeBuilder({ page })
        .include('#lab-forced-colors')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  }
}
