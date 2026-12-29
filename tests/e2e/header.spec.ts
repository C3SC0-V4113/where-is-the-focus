import { expect, test, type Locator } from '@playwright/test';

import { waitForHydration } from './hydration';

const locales = [
  {
    route: '/',
    languageLabel: 'Idioma',
    currentLanguage: 'ES (Español)',
    otherLanguage: 'EN (English)',
    light: 'Claro',
    dark: 'Oscuro',
    theme: 'Tema',
    skipLink: 'Saltar al contenido',
  },
  {
    route: '/en/',
    languageLabel: 'Language',
    currentLanguage: 'EN (English)',
    otherLanguage: 'ES (Español)',
    light: 'Light',
    dark: 'Dark',
    theme: 'Theme',
    skipLink: 'Skip to content',
  },
] as const;

const colorModes = [
  { name: '', forcedColors: 'none' as const, isForcedColors: false },
  { name: ' in forced colors', forcedColors: 'active' as const, isForcedColors: true },
];

async function readIndicator(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      borderWidths: [
        Number.parseFloat(style.borderTopWidth),
        Number.parseFloat(style.borderRightWidth),
        Number.parseFloat(style.borderBottomWidth),
        Number.parseFloat(style.borderLeftWidth),
      ],
      borderStyle: style.borderTopStyle,
      boxShadow: style.boxShadow,
      textDecorationLine: style.textDecorationLine,
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
}

async function readBox(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return { x: box!.x, y: box!.y, width: box!.width, height: box!.height };
}

function expectBoxesEqual(first: Awaited<ReturnType<typeof readBox>>, second: typeof first) {
  for (const dimension of ['x', 'y', 'width', 'height'] as const) {
    expect(
      Math.abs(first[dimension] - second[dimension]),
      `${dimension} changed from ${first[dimension]} to ${second[dimension]}`
    ).toBeLessThanOrEqual(0.5);
  }
}

function splitShadowLayers(boxShadow: string) {
  if (boxShadow === 'none') {
    return [];
  }

  const layers: string[] = [];
  let depth = 0;
  let start = 0;

  for (const [index, character] of [...boxShadow].entries()) {
    if (character === '(') {
      depth += 1;
    } else if (character === ')') {
      depth -= 1;
    } else if (character === ',' && depth === 0) {
      layers.push(boxShadow.slice(start, index).trim());
      start = index + 1;
    }
  }

  layers.push(boxShadow.slice(start).trim());
  return layers;
}

async function expectLanguageMarker(link: Locator, forcedColors: boolean) {
  const focus = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    const probe = document.createElement('span');
    probe.style.color = getComputedStyle(document.documentElement)
      .getPropertyValue('--brand')
      .trim();
    document.body.append(probe);
    const brand = getComputedStyle(probe).color;
    probe.remove();
    return {
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
      boxShadow: style.boxShadow,
      backgroundColor: style.backgroundColor,
      brand,
    };
  });

  expect(focus.outlineStyle).toBe('solid');
  if (forcedColors) {
    expect(focus.outlineWidth).toBe('3px');
    expect(focus.outlineColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(focus.boxShadow).toBe('none');
    return;
  }

  // Marker: solid brand fill with a transparent outline underneath for forced colors.
  expect(focus.outlineWidth).toBe('2px');
  expect(focus.outlineColor).toBe('rgba(0, 0, 0, 0)');
  expect(focus.backgroundColor).toBe(focus.brand);
  // Tailwind composes box-shadow from several layers; only the painted ones count.
  expect(
    splitShadowLayers(focus.boxShadow).filter((layer) => !layer.startsWith('rgba(0, 0, 0, 0)'))
  ).toHaveLength(1);
}

for (const locale of locales) {
  test(
    'keeps the header controls on one row at mobile widths at ' + locale.route,
    async ({ page }) => {
      const header = page.locator('header');

      for (const width of [320, 375, 640]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(locale.route);

        const geometry = await header.evaluate((element) => {
          const headerRect = element.getBoundingClientRect();
          const brandRect = element.querySelector(':scope > a')?.getBoundingClientRect();
          const navRect = element.querySelector('nav')?.getBoundingClientRect();
          const themeRect = element.querySelector('[role="group"]')?.getBoundingClientRect();
          const style = getComputedStyle(element);
          if (!brandRect || !navRect || !themeRect) {
            throw new Error('Header brand or controls are missing.');
          }

          return {
            brandCenter: brandRect.top + brandRect.height / 2,
            navCenter: navRect.top + navRect.height / 2,
            themeCenter: themeRect.top + themeRect.height / 2,
            groupGap: themeRect.left - navRect.right,
            themeRight: themeRect.right,
            contentRight:
              headerRect.right -
              Number.parseFloat(style.borderRightWidth) -
              Number.parseFloat(style.paddingRight),
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
          };
        });

        expect(Math.abs(geometry.brandCenter - geometry.navCenter)).toBeLessThanOrEqual(1);
        expect(Math.abs(geometry.brandCenter - geometry.themeCenter)).toBeLessThanOrEqual(1);
        expect(geometry.groupGap).toBeCloseTo(6, 0);
        expect(Math.abs(geometry.themeRight - geometry.contentRight)).toBeLessThanOrEqual(1);
        expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);

        await expect(page.getByRole('link', { name: locale.currentLanguage })).toBeVisible();
        await expect(page.getByRole('link', { name: locale.otherLanguage })).toBeVisible();
        await expect(page.getByRole('button', { name: locale.light, exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: locale.dark })).toBeVisible();

        for (const target of [
          page.getByRole('link', { name: locale.currentLanguage }),
          page.getByRole('link', { name: locale.otherLanguage }),
          page.getByRole('button', { name: locale.light, exact: true }),
          page.getByRole('button', { name: locale.dark }),
        ]) {
          const box = await target.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThanOrEqual(24);
          expect(box!.height).toBeGreaterThanOrEqual(24);
        }

        await expect(page.getByRole('link', { name: locale.currentLanguage })).toHaveAttribute(
          'aria-current',
          'page'
        );
        await expect(page.getByRole('button', { name: locale.light, exact: true })).toHaveAttribute(
          'aria-pressed',
          'true'
        );
      }
    }
  );

  test('shows theme labels only from the small breakpoint at ' + locale.route, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(locale.route);
    await expect(page.getByRole('button', { name: locale.light, exact: true })).toBeVisible();
    for (const label of [locale.light, locale.dark]) {
      const box = await page.getByRole('banner').getByText(label, { exact: true }).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeLessThanOrEqual(1);
      expect(box!.height).toBeLessThanOrEqual(1);
    }

    for (const width of [640, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(locale.route);
      await page.evaluate(() => document.fonts.ready);

      for (const label of [locale.light, locale.dark]) {
        const box = await page.getByRole('banner').getByText(label, { exact: true }).boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeGreaterThan(1);
        expect(box!.height).toBeGreaterThan(1);
      }

      const labelFits = await page.getByRole('group', { name: locale.theme }).evaluate((group) =>
        [...group.querySelectorAll('button')].map((button) => {
          const label = button.querySelector('span');
          if (!label || label.getClientRects().length === 0) {
            return null;
          }

          const buttonRect = button.getBoundingClientRect();
          const labelRect = label.getBoundingClientRect();
          const style = getComputedStyle(button);
          const contentRight =
            buttonRect.right -
            Number.parseFloat(style.borderRightWidth) -
            Number.parseFloat(style.paddingRight);

          return {
            label: label.textContent,
            scrollWidth: button.scrollWidth,
            clientWidth: button.clientWidth,
            labelRight: labelRect.right,
            contentRight,
          };
        })
      );

      for (const fit of labelFits) {
        expect(fit, 'theme label should be visible').not.toBeNull();
        expect(fit!.scrollWidth, `${fit!.label} overflows its button`).toBeLessThanOrEqual(
          fit!.clientWidth
        );
        expect(
          fit!.labelRight,
          `${fit!.label} extends beyond its button content area`
        ).toBeLessThanOrEqual(fit!.contentRight + 0.5);
      }
    }
    const row = await page.locator('header').evaluate((header) => {
      const brand = header.querySelector(':scope > a')!.getBoundingClientRect();
      const theme = header.querySelector('[role="group"]')!.getBoundingClientRect();
      return Math.abs(brand.top + brand.height / 2 - (theme.top + theme.height / 2));
    });
    expect(row).toBeLessThanOrEqual(1);
  });

  test('keeps toggle boxes unchanged when selection moves at ' + locale.route, async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem('foco-theme'));

    for (const width of [320, 375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');

      const spanishLink = page.getByRole('link', { name: 'ES (Español)' });
      const englishLink = page.getByRole('link', { name: 'EN (English)' });
      const lightButton = page.getByRole('button', { name: 'Claro' });
      const darkButton = page.getByRole('button', { name: 'Oscuro' });
      const spanishBox = await readBox(spanishLink);
      const englishBox = await readBox(englishLink);
      const lightBox = await readBox(lightButton);
      const darkBox = await readBox(darkButton);
      expect(lightBox.width).toBeGreaterThan(0);
      expect(lightBox.height).toBeGreaterThan(0);
      expect(darkBox.width).toBeGreaterThan(0);
      expect(darkBox.height).toBeGreaterThan(0);

      await waitForHydration(darkButton);
      await darkButton.click();
      expectBoxesEqual(lightBox, await readBox(lightButton));
      expectBoxesEqual(darkBox, await readBox(darkButton));
      await lightButton.click();
      expectBoxesEqual(lightBox, await readBox(lightButton));
      expectBoxesEqual(darkBox, await readBox(darkButton));

      await page.goto('/en/');
      expectBoxesEqual(spanishBox, await readBox(page.getByRole('link', { name: 'ES (Español)' })));
      expectBoxesEqual(englishBox, await readBox(page.getByRole('link', { name: 'EN (English)' })));
    }
  });

  for (const colorMode of colorModes) {
    test(
      'marks selected language and theme without color alone at ' + locale.route + colorMode.name,
      async ({ page }) => {
        await page.emulateMedia({ forcedColors: colorMode.forcedColors });
        await page.goto(locale.route);

        const selectedLanguage = page.getByRole('link', { name: locale.currentLanguage });
        const otherLanguage = page.getByRole('link', { name: locale.otherLanguage });
        const selectedTheme = page.getByRole('button', { name: locale.light, exact: true });
        const otherTheme = page.getByRole('button', { name: locale.dark });
        const [selectedLanguageStyle, otherLanguageStyle, selectedThemeStyle, otherThemeStyle] =
          await Promise.all([
            readIndicator(selectedLanguage),
            readIndicator(otherLanguage),
            readIndicator(selectedTheme),
            readIndicator(otherTheme),
          ]);

        // The language switch is two plain text links: the current one is underlined, not boxed.
        expect(selectedLanguageStyle.borderWidths).toEqual([0, 0, 0, 0]);
        expect(otherLanguageStyle.borderWidths).toEqual([0, 0, 0, 0]);
        expect(selectedLanguageStyle.textDecorationLine).toBe('underline');
        expect(otherLanguageStyle.textDecorationLine).toBe('none');
        expect(selectedThemeStyle.borderWidths).toEqual([1, 1, 1, 1]);
        expect(otherThemeStyle.borderWidths).toEqual([1, 1, 1, 1]);
        expect(selectedThemeStyle.borderStyle).toBe('solid');
        expect(selectedLanguageStyle.boxShadow).toBe('none');
        expect(otherLanguageStyle.boxShadow).toBe('none');
        expect(selectedThemeStyle.boxShadow !== 'none' || colorMode.isForcedColors).toBe(true);
        expect(otherThemeStyle.boxShadow).toBe('none');
        expect(
          selectedLanguageStyle.outlineStyle !== 'none' && selectedLanguageStyle.outlineWidth > 0
        ).toBe(false);
        expect(
          otherLanguageStyle.outlineStyle !== 'none' && otherLanguageStyle.outlineWidth > 0
        ).toBe(false);
        expect(
          selectedThemeStyle.outlineStyle !== 'none' && selectedThemeStyle.outlineWidth > 0
        ).toBe(colorMode.isForcedColors);
        expect(otherThemeStyle.outlineStyle !== 'none' && otherThemeStyle.outlineWidth > 0).toBe(
          false
        );
      }
    );
  }

  for (const colorMode of colorModes) {
    test(
      'marks the focused language link' + colorMode.name + ' at ' + locale.route,
      async ({ page }) => {
        await page.emulateMedia({ forcedColors: colorMode.forcedColors });
        await page.goto(locale.route);
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: locale.skipLink })).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(page.locator('header').locator(':scope > a')).toBeFocused();
        for (const languageName of ['ES (Español)', 'EN (English)']) {
          await page.keyboard.press('Tab');
          await expect(page.getByRole('link', { name: languageName })).toBeFocused();
          await expectLanguageMarker(
            page.getByRole('link', { name: languageName }),
            colorMode.isForcedColors
          );
        }
      }
    );
  }

  test('keeps the documented header tab order at ' + locale.route, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(locale.route);

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: locale.skipLink })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('header').locator(':scope > a')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'ES (Español)' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'EN (English)' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: locale.light, exact: true })).toBeFocused();
    await waitForHydration(page.getByRole('button', { name: locale.dark }));
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: locale.dark })).toBeFocused();
  });
}

for (const locale of locales) {
  test('sizes the brand link to its text at ' + locale.route, async ({ page }) => {
    for (const width of [1280, 768, 375]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(locale.route);
      const sizes = await page.locator('header > a').evaluate((link) => {
        const range = document.createRange();
        range.selectNodeContents(link);
        return {
          link: link.getBoundingClientRect().width,
          text: range.getBoundingClientRect().width,
        };
      });
      expect(Math.abs(sizes.link - sizes.text)).toBeLessThanOrEqual(1);
    }
  });
}
