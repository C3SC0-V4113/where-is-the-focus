import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ baseURL: 'https://127.0.0.1:8787', ignoreHTTPSErrors: true });

const editorialHeadings: Record<string, string[]> = {
  '/': [
    'El foco también es diseño',
    'El problema no es el foco. Es el anillo que nadie diseñó.',
    'Visible, sin tapar y con contraste',
    'Mostrarlo solo cuando hace falta',
    'Un anillo pensado para el fondo donde vive',
    'Cualquier cambio claro sirve',
    'Visible también significa a la vista',
    'Cuando cambia la pantalla, decide tú a dónde va el foco',
    'Lo que suele preguntarse en el equipo',
    'Llévatelo a tu proyecto',
    '¿Sabes dónde está el foco en tu interfaz ahora mismo?',
    'Referencias',
  ],
  '/en/': [
    'Focus is design too',
    'The problem isn’t focus. It’s the ring nobody designed.',
    'Visible, uncovered, with enough contrast',
    'Show it only when it’s needed',
    'A ring designed for the background it lives on',
    'Any clear change works',
    'Visible also means in view',
    'When the screen changes, decide where focus goes',
    'What teams usually ask',
    'Take it to your project',
    'Do you know where focus is in your interface right now?',
    'References',
  ],
  '/missing': ['Página no encontrada', 'Referencias'],
  '/en/missing': ['Page not found', 'References'],
};

const navigations: Record<string, string[]> = {
  '/': ['Idioma', 'Contenido', 'Ejemplo de navegación'],
  '/en/': ['Language', 'Contents', 'Navigation example'],
  '/missing': ['Idioma'],
  '/en/missing': ['Language'],
};
const regionNames: Record<string, string[]> = {
  '/': editorialHeadings['/']!.slice(1, -1),
  '/en/': editorialHeadings['/en/']!.slice(1, -1),
  '/missing': [editorialHeadings['/missing']![0]!],
  '/en/missing': [editorialHeadings['/en/missing']![0]!],
};

for (const path of ['/', '/en/', '/missing', '/en/missing']) {
  test(`${path} exposes named landmarks, controls and a coherent heading hierarchy`, async ({
    page,
  }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(path.includes('missing') ? 404 : 200);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.locator('h1,h2')).toHaveText(editorialHeadings[path]!);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(editorialHeadings[path]![0]!);
    const navigation = navigations[path]!;
    await expect(page.getByRole('navigation')).toHaveCount(navigation.length);
    for (const name of navigation)
      await expect(page.getByRole('navigation', { name, exact: true })).toHaveCount(1);
    const regions = regionNames[path]!;
    await expect(page.getByRole('region')).toHaveCount(regions.length);
    for (const name of regions)
      await expect(page.getByRole('region', { name, exact: true })).toHaveCount(1);
    const headings = await page
      .locator('h1,h2,h3,h4,h5,h6')
      .evaluateAll((elements) => elements.map((element) => Number(element.tagName.slice(1))));
    expect(headings.filter((level) => level === 1)).toHaveLength(1);
    for (let index = 1; index < headings.length; index++) {
      expect(headings[index]!).toBeLessThanOrEqual(headings[index - 1]! + 1);
    }
    const navigationNames = await page
      .getByRole('navigation')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('aria-label')));
    expect(navigationNames.every(Boolean)).toBe(true);
    expect(new Set(navigationNames).size).toBe(navigationNames.length);
    const results = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name', 'input-button-name', 'select-name', 'label'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test('touch icon and browser theme color follow the current theme without CSP errors', async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem('foco-theme', 'light');
    document.addEventListener('securitypolicyviolation', (event) => {
      (window as unknown as { violations: string[] }).violations.push(event.effectiveDirective);
    });
    (window as unknown as { violations: string[] }).violations = [];
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/apple-touch-icon.png'
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('sizes', '180x180');
  const icon = await request.get('/apple-touch-icon.png');
  expect(icon.status()).toBe(200);
  expect(icon.headers()['content-type']).toContain('image/png');
  const data = await icon.body();
  expect(data.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect(data.readUInt32BE(16)).toBe(180);
  expect(data.readUInt32BE(20)).toBe(180);
  const loaded = await page.evaluate(async () => {
    const image = new Image();
    image.src = '/apple-touch-icon.png';
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  });
  expect(loaded).toEqual([180, 180]);
  const color = page.locator('meta[name="theme-color"]');
  await expect(color).toHaveAttribute('content', /^#(fff|ffffff)$/);
  await page.locator('header [data-slot="toggle-group-item"]').last().click();
  await expect(color).toHaveAttribute('content', '#0a0a0a');
  expect(
    await page.evaluate(() => (window as unknown as { violations: string[] }).violations)
  ).toEqual([]);
  expect(errors).toEqual([]);
});

for (const path of ['/', '/en/']) {
  test(`${path} gives island controls accessible names in expanded states`, async ({ page }) => {
    await page.goto(path);
    for (const id of [
      'lab-fv',
      'lab-ring',
      'lab-scroll-padding',
      'lab-forced-colors',
      'lab-modal',
      'lab-tabs',
      'lab-checklist',
    ]) {
      const lab = page.locator(`#${id}`);
      await lab.scrollIntoViewIfNeeded();
      await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
    }
    const faq = page.locator('#questions [data-slot="accordion-trigger"]').first();
    await faq.scrollIntoViewIfNeeded();
    await expect(page.locator('#questions astro-island[ssr]')).toHaveCount(0);
    await faq.click();
    await expect(faq).toHaveAttribute('aria-expanded', 'true');
    for (const trigger of await page.locator('[data-pattern-code-trigger]').all()) {
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    }
    for (const role of [
      'tab',
      'switch',
      'slider',
      'radiogroup',
      'checkbox',
      'progressbar',
    ] as const) {
      const controls = page.getByRole(role);
      await expect(controls.first()).toBeAttached();
      for (const control of await controls.all()) await expect(control).toHaveAccessibleName(/\S/);
    }
    await page.locator('#lab-modal [aria-haspopup="dialog"]').first().click();
    await expect(page.getByRole('alertdialog')).toHaveAccessibleName(/\S/);
    await expect(page.getByRole('alertdialog').getByRole('button').first()).toHaveAccessibleName(
      /\S/
    );
    await page.keyboard.press('Escape');
    const results = await new AxeBuilder({ page })
      .withRules(['button-name', 'link-name', 'aria-allowed-attr', 'aria-valid-attr-value'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
