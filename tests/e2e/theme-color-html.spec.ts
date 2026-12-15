import { expect, test } from '@playwright/test';

// The built CSS is minified, so #ffffff may come back as #fff.
const expandHex = (value: string) =>
  /^#[0-9a-f]{3}$/i.test(value) ? `#${[...value.slice(1)].map((d) => d + d).join('')}` : value;

test.use({ javaScriptEnabled: false });

for (const path of ['/', '/en/']) {
  test(`${path} ships a valid theme-color meta equal to the light token without JavaScript`, async ({
    page,
    request,
  }) => {
    const html = await (await request.get(path)).text();
    const content = /<meta name="theme-color" content="([^"]+)"/.exec(html)?.[1];
    expect(content).toMatch(/^#[0-9a-f]{3,8}$/i);

    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(path);
    const token = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--theme-color').trim()
    );
    expect(expandHex(content!)).toBe(expandHex(token));
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', content!);
  });
}
