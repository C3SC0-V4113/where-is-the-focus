import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { protectCriteria } from '@/lib/protect-criteria';
const storageKey = 'foco-check';

const locales = protectCriteria([
  {
    route: '/',
    title: 'Lista de comprobación',
    progress: 'Progreso de la lista de comprobación',
    of: 'de',
    items: [
      {
        name: 'Recorrí la página entera con Tab y siempre supe dónde estaba.',
        hint: '2.4.7 · empieza por aquí',
      },
      {
        name: 'Los estilos de foco usan :focus-visible (o focus-visible: en Tailwind).',
        hint: 'Excepción: campos de texto, donde :focus es correcto.',
      },
      {
        name: 'El indicador tiene 3:1 de contraste en todos los fondos donde aparece.',
        hint: '1.4.11 · revisa marca, oscuro y fotos',
      },
      {
        name: 'Hay un outline transparente debajo de cada foco hecho con sombras o fondos.',
        hint: 'Modo de alto contraste de Windows',
      },
      {
        name: 'Ninguna cabecera, banner o chat tapa el elemento enfocado.',
        hint: '2.4.11 · prueba con Tab y con Shift + Tab',
      },
      { name: 'Al cerrar modales el foco vuelve al botón que los abrió.', hint: '2.4.3' },
      {
        name: 'Pestañas, menús y listas usan un solo Tab y flechas dentro.',
        hint: 'Patrones ARIA del W3C',
      },
      {
        name: 'Hay un enlace «Saltar al contenido» que aparece al recibir el foco.',
        hint: '2.4.1 · esta página tiene uno',
      },
    ],
  },
  {
    route: '/en/',
    title: 'Checklist',
    progress: 'Checklist progress',
    of: 'of',
    items: [
      {
        name: 'I moved through the whole page with Tab and always knew where I was.',
        hint: '2.4.7 · start here',
      },
      {
        name: 'Focus styles use :focus-visible (or focus-visible: in Tailwind).',
        hint: 'Exception: text fields, where :focus is correct.',
      },
      {
        name: 'The indicator has 3:1 contrast on every background where it appears.',
        hint: '1.4.11 · check brand, dark and photos',
      },
      {
        name: 'There’s a transparent outline under every focus style made with shadows or backgrounds.',
        hint: 'Windows high contrast mode',
      },
      {
        name: 'No header, banner or chat covers the focused element.',
        hint: '2.4.11 · test with Tab and Shift + Tab',
      },
      { name: 'When modals close, focus returns to the button that opened them.', hint: '2.4.3' },
      {
        name: 'Tabs, menus and lists use a single Tab stop and arrow keys inside.',
        hint: 'W3C ARIA patterns',
      },
      {
        name: 'There’s a “Skip to content” link that appears when it receives focus.',
        hint: '2.4.1 · this page has one',
      },
    ],
  },
] as const);

type Locale = (typeof locales)[number];

async function openLab(page: Page, locale: Locale) {
  await page.goto(locale.route);
  const lab = page.locator('#lab-checklist');
  const island = lab.locator('astro-island');
  return { lab, island };
}

async function loadLab(page: Page, locale: Locale) {
  const { lab, island } = await openLab(page, locale);
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toBeVisible();
  await expect(lab.locator('[data-slot=lab-title]')).toHaveText(locale.title);
  await expect(island).not.toHaveAttribute('ssr');

  const checkboxes = lab.getByRole('checkbox');
  const progress = lab.getByRole('progressbar', { name: locale.progress });
  await expect(checkboxes).toHaveCount(8);
  return { lab, checkboxes, progress };
}

for (const locale of locales) {
  test.describe(`checklist at ${locale.route}`, () => {
    test('names and describes the 8 checkboxes before hydration', async ({ page }) => {
      const { lab, island } = await openLab(page, locale);
      await expect(island).toHaveAttribute('ssr', '');

      await expect(lab.getByRole('list').getByRole('listitem')).toHaveCount(8);
      for (const { name, hint } of locale.items) {
        const checkbox = lab.getByRole('checkbox', { name, exact: true });
        await expect(checkbox).toHaveAccessibleDescription(hint);
        await expect(checkbox).not.toBeChecked();
      }
      await expect(lab.getByRole('progressbar', { name: locale.progress })).toHaveAttribute(
        'aria-valuetext',
        `0 ${locale.of} 8`
      );
    });

    test('Tab reaches every checkbox and Space toggles it', async ({ page }) => {
      const { checkboxes } = await loadLab(page, locale);

      await page.locator('#questions [data-slot="accordion-trigger"]').last().focus();
      await page.keyboard.press('Tab');
      for (const [index, { name }] of locale.items.entries()) {
        const checkbox = checkboxes.nth(index);
        await expect(checkbox).toBeFocused();
        await expect(checkbox).toHaveAccessibleName(name);

        await page.keyboard.press('Space');
        await expect(checkbox).toBeChecked();
        await page.keyboard.press('Space');
        await expect(checkbox).not.toBeChecked();

        await page.keyboard.press('Tab');
      }
      await expect(checkboxes.last()).not.toBeFocused();
    });

    test('clicking the label toggles the checkbox', async ({ page }) => {
      const { lab } = await loadLab(page, locale);
      const checkbox = lab.getByRole('checkbox', { name: locale.items[5].name, exact: true });
      const label = lab.getByText(locale.items[5].name, { exact: true });

      await label.click();
      await expect(checkbox).toBeChecked();
      await label.click();
      await expect(checkbox).not.toBeChecked();
    });

    test('updates the counter and the progress bar', async ({ page }) => {
      const { lab, checkboxes, progress } = await loadLab(page, locale);
      const count = (n: number) => `${n} ${locale.of} 8`;

      await expect(lab.getByText(count(0), { exact: true })).toBeVisible();
      await expect(progress).toHaveAttribute('aria-valuenow', '0');

      for (const index of [0, 3, 7]) await checkboxes.nth(index).check();
      await expect(lab.getByText(count(3), { exact: true })).toBeVisible();
      await expect(progress).toHaveAttribute('aria-valuenow', '3');
      await expect(progress).toHaveAttribute('aria-valuemax', '8');
      await expect(progress).toHaveAttribute('aria-valuetext', count(3));

      await checkboxes.nth(3).uncheck();
      await expect(lab.getByText(count(2), { exact: true })).toBeVisible();
      await expect(progress).toHaveAttribute('aria-valuenow', '2');
    });

    test('keeps the checked items after a reload', async ({ page }) => {
      const { checkboxes } = await loadLab(page, locale);
      await checkboxes.nth(1).check();
      await checkboxes.nth(6).check();
      await expect
        .poll(() => page.evaluate((key) => localStorage.getItem(key), storageKey))
        .toBe(JSON.stringify([false, true, false, false, false, false, true, false]));

      await page.reload();
      const reloaded = await loadLab(page, locale);

      await expect(reloaded.checkboxes.nth(1)).toBeChecked();
      await expect(reloaded.checkboxes.nth(6)).toBeChecked();
      await expect(reloaded.checkboxes.nth(0)).not.toBeChecked();
      await expect(reloaded.progress).toHaveAttribute('aria-valuenow', '2');
    });

    test('respects a list saved in the artifact format', async ({ page }) => {
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
        storageKey,
        JSON.stringify([true, true, true, false, false, false, false, true]),
      ] as const);
      const { checkboxes, progress } = await loadLab(page, locale);

      for (const index of [0, 1, 2, 7]) await expect(checkboxes.nth(index)).toBeChecked();
      for (const index of [3, 4, 5, 6]) await expect(checkboxes.nth(index)).not.toBeChecked();
      await expect(progress).toHaveAttribute('aria-valuenow', '4');
    });

    test('has no automatically detectable accessibility violations', async ({ page }) => {
      const { checkboxes } = await loadLab(page, locale);
      await checkboxes.nth(0).check();

      const results = await new AxeBuilder({ page })
        .include('#lab-checklist')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  });
}
