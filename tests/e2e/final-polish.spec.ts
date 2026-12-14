import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ baseURL: 'https://127.0.0.1:8787', ignoreHTTPSErrors: true });

for (const path of ['/', '/en/', '/missing', '/en/missing']) {
  test(`${path} exposes named landmarks, controls and a coherent heading hierarchy`, async ({
    page,
  }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(path.includes('missing') ? 404 : 200);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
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
  await expect(color).toHaveAttribute('content', '#ffffff');
  await page.locator('header [data-slot="toggle-group-item"]').last().click();
  await expect(color).toHaveAttribute('content', '#0a0a0a');
  expect(
    await page.evaluate(() => (window as unknown as { violations: string[] }).violations)
  ).toEqual([]);
  expect(errors).toEqual([]);
});
