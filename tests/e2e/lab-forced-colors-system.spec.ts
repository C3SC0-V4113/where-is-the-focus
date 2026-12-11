import { expect, test, type Locator, type Page } from '@playwright/test';

import { tabToButton } from './lab-tab-to-button';

const locales = [
  {
    route: '/',
    switch: 'Simular alto contraste',
    buttons: ['Solo sombra', 'Contorno transparente + sombra', 'Solo cambio de fondo'],
  },
  {
    route: '/en/',
    switch: 'Simulate high contrast',
    buttons: ['Shadow only', 'Transparent outline + shadow', 'Background change only'],
  },
] as const;

async function loadLab(page: Page, locale: (typeof locales)[number], simulated: boolean) {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto(locale.route);
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const lab = page.locator('#lab-forced-colors');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toBeVisible();
  await expect(lab.locator('astro-island[component-export="LabForcedColors"][ssr]')).toHaveCount(0);
  const control = lab.getByRole('switch', { name: locale.switch, exact: true });
  if (simulated) await control.click();
  await expect(control).toHaveAttribute('aria-checked', String(simulated));
  const buttons = locale.buttons.map((name) => lab.getByRole('button', { name, exact: true }));
  return { lab, buttons };
}

async function readFocusIndicator(button: Locator) {
  return button.evaluate((element) => {
    const style = getComputedStyle(element);
    const probe = document.createElement('span');
    probe.style.color = 'Highlight';
    document.body.append(probe);
    const highlight = getComputedStyle(probe).color;
    probe.remove();
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
      outlineOffset: style.outlineOffset,
      backgroundColor: style.backgroundColor,
      highlight,
      boxShadow: style.boxShadow,
    };
  });
}

for (const locale of locales) {
  for (const simulated of [false, true]) {
    test(`${locale.route} Lab 4 keeps only b2 visible in forced colors (simulation ${simulated})`, async ({
      page,
    }) => {
      const { buttons } = await loadLab(page, locale, simulated);
      await tabToButton(page, buttons[0]!, 'Tab did not reach a Lab 4 button in forced colors.');
      const shadowOnly = await readFocusIndicator(buttons[0]!);
      expect(shadowOnly.outlineStyle === 'none' || shadowOnly.outlineWidth === '0px').toBe(true);
      expect(shadowOnly.boxShadow).toBe('none');

      await page.keyboard.press('Tab');
      await expect(buttons[1]!).toBeFocused();
      const outlineAndShadow = await readFocusIndicator(buttons[1]!);
      expect(outlineAndShadow.outlineStyle).toBe('solid');
      expect(outlineAndShadow.outlineWidth).toBe('3px');
      expect(outlineAndShadow.outlineOffset).toBe('2px');
      expect(outlineAndShadow.outlineColor).toBe(outlineAndShadow.highlight);
      expect(outlineAndShadow.boxShadow).toBe('none');

      const backgroundBeforeFocus = await buttons[2]!.evaluate(
        (element) => getComputedStyle(element).backgroundColor
      );
      await page.keyboard.press('Tab');
      await expect(buttons[2]!).toBeFocused();
      const backgroundOnly = await readFocusIndicator(buttons[2]!);
      expect(backgroundOnly.outlineStyle === 'none' || backgroundOnly.outlineWidth === '0px').toBe(
        true
      );
      expect(backgroundOnly.boxShadow).toBe('none');
      expect(backgroundOnly.backgroundColor).toBe(backgroundBeforeFocus);
    });
  }
}
