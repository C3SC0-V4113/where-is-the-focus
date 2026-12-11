import { expect, test, type Locator } from '@playwright/test';

const themes = ['light', 'dark'] as const;
const transparent = [0, 0, 0, 0];
const paper = [255, 255, 255, 255];
const ink = [20, 20, 20, 255];
const stageLight = [238, 240, 251, 255];
const stageDark = [20, 23, 42, 255];
const stageBrand = [29, 47, 216, 255];

function expectedAppearance(
  backgroundColor: number[],
  color: number[],
  borderTopColor = transparent,
  borderTopWidth = '0px',
  borderTopLeftRadius = '8px'
) {
  return { backgroundColor, color, borderTopColor, borderTopWidth, borderTopLeftRadius };
}

const lab2DarkOnLight = expectedAppearance(ink, paper, transparent, '0px', '10px');
const lab2LightOnDark = expectedAppearance(paper, ink, transparent, '0px', '10px');
const lab4Light = expectedAppearance(ink, paper, transparent, '0px', '10px');
const lab4Dark = lab4Light;
const expectedSamples = {
  light: {
    lab1Focus: expectedAppearance([10, 10, 10, 255], paper),
    lab1FocusVisible: expectedAppearance([10, 10, 10, 255], paper),
    lab2: lab2DarkOnLight,
    lab4ShadowOnly: lab4Light,
    lab4OutlineShadow: lab4Light,
    lab4BackgroundOnly: lab4Light,
    lab5Focus: expectedAppearance([10, 10, 10, 255], paper),
    lab5FocusVisible: expectedAppearance([10, 10, 10, 255], paper),
    gallery: expectedAppearance(transparent, [10, 10, 10, 255], [10, 10, 10, 255], '2px', 'full'),
  },
  dark: {
    lab1Focus: expectedAppearance([250, 250, 250, 255], [10, 10, 10, 255]),
    lab1FocusVisible: expectedAppearance([250, 250, 250, 255], [10, 10, 10, 255]),
    lab2: lab2DarkOnLight,
    lab4ShadowOnly: lab4Dark,
    lab4OutlineShadow: lab4Dark,
    lab4BackgroundOnly: lab4Dark,
    lab5Focus: expectedAppearance([250, 250, 250, 255], [10, 10, 10, 255]),
    lab5FocusVisible: expectedAppearance([250, 250, 250, 255], [10, 10, 10, 255]),
    gallery: expectedAppearance(
      transparent,
      [250, 250, 250, 255],
      [250, 250, 250, 255],
      '2px',
      'full'
    ),
  },
};
const expectedBackgrounds = {
  Claro: { stage: { backgroundColor: stageLight, usesGradient: false }, specimen: lab2DarkOnLight },
  Oscuro: { stage: { backgroundColor: stageDark, usesGradient: false }, specimen: lab2LightOnDark },
  Marca: { stage: { backgroundColor: stageBrand, usesGradient: false }, specimen: lab2LightOnDark },
  Foto: { stage: { backgroundColor: transparent, usesGradient: true }, specimen: lab2LightOnDark },
};
async function appearance(element: Locator) {
  return element.evaluate(async (node) => {
    await Promise.all(node.getAnimations().map((animation) => animation.finished.catch(() => {})));
    const style = getComputedStyle(node);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');
    const rgba = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data);
    };
    return {
      backgroundColor: rgba(style.backgroundColor),
      color: rgba(style.color),
      borderTopColor: rgba(style.borderTopColor),
      borderTopWidth: style.borderTopWidth,
      borderTopLeftRadius:
        parseFloat(style.borderTopLeftRadius) >= 1e6 ? 'full' : style.borderTopLeftRadius,
    };
  });
}

async function waitForLabHydration(lab: Locator, component: string) {
  await expect(lab.locator(`astro-island[component-export="${component}"][ssr]`)).toHaveCount(0);
}

for (const theme of themes) {
  test(`six specimen appearance baselines and Lab 2 backgrounds in ${theme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((value) => localStorage.setItem('foco-theme', value), theme);
    await page.goto('/');
    await expect
      .poll(() => page.locator('html').evaluate((node) => node.classList.contains('dark')))
      .toBe(theme === 'dark');

    const samples: Record<string, Awaited<ReturnType<typeof appearance>>> = {};
    const focusLab = page.locator('#focus-visible');
    await focusLab.scrollIntoViewIfNeeded();
    await waitForLabHydration(focusLab, 'LabFocusVisible');
    const focusButtons = focusLab.locator('#lab-fv').getByRole('button', {
      name: 'Guardar cambios',
    });
    await expect(focusButtons).toHaveCount(2);
    samples.lab1Focus = await appearance(focusButtons.nth(0));
    samples.lab1FocusVisible = await appearance(focusButtons.nth(1));

    const ringLab = page.locator('#lab-ring');
    await ringLab.scrollIntoViewIfNeeded();
    await waitForLabHydration(ringLab, 'LabRing');
    const ringButton = ringLab.locator('[data-lab-ring-specimen]');
    await expect(ringButton).toBeVisible();
    samples.lab2 = await appearance(ringButton);

    const forcedColorsLab = page.locator('#obscured #lab-forced-colors');
    await forcedColorsLab.scrollIntoViewIfNeeded();
    await waitForLabHydration(forcedColorsLab, 'LabForcedColors');
    samples.lab4ShadowOnly = await appearance(
      forcedColorsLab.getByRole('button', { name: 'Solo sombra', exact: true })
    );
    samples.lab4OutlineShadow = await appearance(
      forcedColorsLab.getByRole('button', {
        name: 'Contorno transparente + sombra',
        exact: true,
      })
    );
    samples.lab4BackgroundOnly = await appearance(
      forcedColorsLab.getByRole('button', { name: 'Solo cambio de fondo', exact: true })
    );

    const dialogLab = page.locator('#focus-move #lab-modal');
    await dialogLab.scrollIntoViewIfNeeded();
    await waitForLabHydration(dialogLab, 'LabDialog');
    const dialogButtons = dialogLab.getByRole('button', { name: /Eliminar proyecto/ });
    await expect(dialogButtons).toHaveCount(2);
    samples.lab5Focus = await appearance(dialogButtons.nth(0));
    samples.lab5FocusVisible = await appearance(dialogButtons.nth(1));

    const galleryButton = page
      .locator('#beyond-ring')
      .getByRole('button', { name: 'Descargar informe', exact: true });
    await galleryButton.scrollIntoViewIfNeeded();
    await expect(galleryButton).toBeVisible();
    samples.gallery = await appearance(galleryButton);

    const stage = ringLab.locator('[data-lab-ring-stage]');
    const backgroundSamples: Record<string, unknown> = {};
    for (const background of ['Claro', 'Oscuro', 'Marca', 'Foto']) {
      await ringLab.getByRole('radio', { name: background, exact: true }).click();
      backgroundSamples[background] = {
        stage: await stage.evaluate((node) => {
          const style = getComputedStyle(node);
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Canvas 2D context is unavailable.');
          context.fillStyle = style.backgroundColor;
          context.fillRect(0, 0, 1, 1);
          return {
            backgroundColor: Array.from(context.getImageData(0, 0, 1, 1).data),
            usesGradient: style.backgroundImage !== 'none',
          };
        }),
        specimen: await appearance(ringButton),
      };
    }

    expect(samples).toEqual(expectedSamples[theme]);
    expect(backgroundSamples).toEqual(expectedBackgrounds);
  });
}
