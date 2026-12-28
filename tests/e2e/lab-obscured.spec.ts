import { expect, test, type Locator, type Page } from '@playwright/test';

import { getObscuredCoverage } from '@/lib/focus/obscured-geometry';
import { protectCriteria } from '@/lib/protect-criteria';

const locales = protectCriteria([
  {
    route: '/',
    title: 'Laboratorio 3',
    switchLabel: 'Aplicar scroll-padding',
    accept: 'Aceptar',
    shop: 'Tienda',
    cookie: 'Usamos cookies para recordar tu carrito.',
    complete: 'se ve completo.',
    partial: 'queda tapado en parte: cumple 2.4.11 (AA), pero no 2.4.12 (AAA).',
    covered: 'queda tapado por completo. Falla 2.4.11.',
    pass: 'Cumple',
    warn: 'Parcial',
    fail: 'No cumple',
  },
  {
    route: '/en/',
    title: 'Lab 3',
    switchLabel: 'Apply scroll-padding',
    accept: 'Accept',
    shop: 'Shop',
    cookie: 'We use cookies to remember your cart.',
    complete: 'is fully visible.',
    partial: 'is partly covered: meets 2.4.11 (AA), but not 2.4.12 (AAA).',
    covered: 'is fully covered. Fails 2.4.11.',
    pass: 'Pass',
    warn: 'Partial',
    fail: 'Fail',
  },
] as const);

async function loadLab(page: Page, locale: (typeof locales)[number]) {
  await page.goto(locale.route);
  const lab = page.locator('#lab-scroll-padding');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toBeVisible();
  await expect(lab.locator('[data-slot=lab-title]')).toHaveText(locale.title);
  await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);

  const shop = lab.locator('#shop-products').locator('xpath=..');
  const header = shop.getByText(locale.shop, { exact: true }).locator('xpath=..');
  const banner = shop.getByText(locale.cookie, { exact: true }).locator('xpath=..');
  const links = shop.getByRole('link');
  const control = lab.getByRole('switch', { name: locale.switchLabel });
  const status = lab.locator('[aria-live="polite"]');
  await expect(shop).toBeVisible();
  await expect(control).toHaveAccessibleName(locale.switchLabel);
  await expect(status).toBeVisible();
  return { lab, shop, header, banner, links, control, status };
}

async function readCoverage(link: Locator, header: Locator, banner: Locator) {
  const [target, top, bottom] = await Promise.all([
    link.boundingBox(),
    header.boundingBox(),
    banner.boundingBox(),
  ]);
  if (!target || !top || !bottom) return null;
  const rect = ({ y, height }: { y: number; height: number }) => ({ top: y, bottom: y + height });
  return getObscuredCoverage(rect(target), rect(top), rect(bottom));
}

async function expectAnnouncement(
  shop: Locator,
  header: Locator,
  banner: Locator,
  status: Locator,
  link: Locator,
  locale: (typeof locales)[number]
) {
  const name = await link.locator('span').first().innerText();
  await expect(status).toContainText(name);

  await expect(async () => {
    const geometry = await readCoverage(link, header, banner);
    expect(geometry).not.toBeNull();
    const result =
      geometry!.visibleRatio >= 0.99
        ? { label: locale.pass, message: locale.complete }
        : geometry!.visibleRatio > 0
          ? { label: locale.warn, message: locale.partial }
          : { label: locale.fail, message: locale.covered };
    const announcement = await status.innerText();
    expect(announcement).toContain(name);
    expect(announcement.toLowerCase()).toContain(result.label.toLowerCase());
    expect(announcement).toContain(result.message);
    await expect(link).toBeFocused();
    await expect(shop).toBeVisible();
  }).toPass();

  return (await readCoverage(link, header, banner))!;
}

async function tabToLink(page: Page, shop: Locator, link: Locator) {
  await page.keyboard.press('Tab');
  const scrollportFocused = await shop.evaluate((element) => element === document.activeElement);
  if (scrollportFocused) await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
}

async function shiftTabToSwitch(page: Page, shop: Locator, control: Locator) {
  await page.keyboard.press('Shift+Tab');
  const scrollportFocused = await shop.evaluate((element) => element === document.activeElement);
  if (scrollportFocused) await page.keyboard.press('Shift+Tab');
  await expect(control).toBeFocused();
}

for (const locale of locales) {
  test(`${locale.route} Lab 3 uses labeled design-system controls without selector data`, async ({
    page,
  }) => {
    const { lab, control } = await loadLab(page, locale);
    const label = lab.locator('[data-slot="label"]');
    const labelId = await label.getAttribute('id');
    await expect(label).toHaveCount(1);
    await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
    await expect(control).toHaveAttribute('aria-labelledby', labelId ?? '');
    await expect(control).toHaveAccessibleName(locale.switchLabel);
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await label.click();
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await label.click();
    await expect(control).toHaveAttribute('aria-checked', 'false');
    await expect(lab.getByRole('button', { name: locale.accept, exact: true })).toHaveCount(0);
    await expect(lab.getByText(locale.accept, { exact: true })).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    await expect(
      lab.locator(
        '[data-shop], [data-shop-header], [data-shop-product], [data-product-name], [data-cookie-banner], [data-scroll-padding]'
      )
    ).toHaveCount(0);
  });

  test(`${locale.route} Lab 3 switch has a name before hydration`, async ({ page }) => {
    await page.goto(locale.route);
    const lab = page.locator('#lab-scroll-padding');
    await expect(lab.locator('astro-island[ssr]')).toHaveCount(1);
    await expect(lab.locator('[role="switch"]')).toHaveAccessibleName(locale.switchLabel);
  });

  test(`${locale.route} Lab 3 shop does not add an extra header`, async ({ page }) => {
    await page.goto(locale.route);
    await expect(page.locator('header')).toHaveCount(1);
  });

  test(`${locale.route} sample product links do not navigate or reset scroll`, async ({ page }) => {
    const { shop, links } = await loadLab(page, locale);
    const link = links.first();
    await shop.evaluate((element) => {
      element.scrollTop = 0;
    });
    await link.focus();

    const snapshot = () =>
      shop.evaluate((element) => ({
        hash: window.location.hash,
        pageScroll: window.scrollY,
        shopScroll: element.scrollTop,
      }));

    const beforeEnter = await snapshot();
    await page.keyboard.press('Enter');
    await expect.poll(snapshot).toEqual(beforeEnter);

    await link.focus();
    const beforeClick = await snapshot();
    await link.click();
    await expect.poll(snapshot).toEqual(beforeClick);
  });
}

for (const locale of locales) {
  test(`${locale.route} scroll-padding keeps focused products clear of sticky content`, async ({
    page,
  }) => {
    const { shop, header, banner, links, control, status } = await loadLab(page, locale);
    await expect(control).toHaveAttribute('aria-checked', 'false');

    await control.focus();
    await control.press('Space');
    await expect(control).toHaveAttribute('aria-checked', 'true');
    await expect(links).toHaveCount(10);

    const paddedFallbacks: boolean[] = [];
    for (let index = 0; index < 10; index += 1) {
      const link = links.nth(index);
      await tabToLink(page, shop, link);
      await expect
        .poll(() => readCoverage(link, header, banner))
        .toMatchObject({
          visibleRatio: expect.any(Number),
          insideSafeArea: true,
        });
      const geometry = await expectAnnouncement(shop, header, banner, status, link, locale);
      expect(geometry.visibleRatio).toBeGreaterThanOrEqual(0.99);
      paddedFallbacks.push((await shop.getAttribute('data-coverage-fallback')) === 'true');
    }

    for (let index = 8; index >= 0; index -= 1) {
      const link = links.nth(index);
      await page.keyboard.press('Shift+Tab');
      await expect(link).toBeFocused();
      await expect
        .poll(() => readCoverage(link, header, banner))
        .toMatchObject({
          visibleRatio: expect.any(Number),
          insideSafeArea: true,
        });
      const geometry = await expectAnnouncement(shop, header, banner, status, link, locale);
      expect(geometry.visibleRatio).toBeGreaterThanOrEqual(0.99);
    }

    expect(paddedFallbacks.some(Boolean)).toBe(test.info().project.name === 'firefox');

    await shiftTabToSwitch(page, shop, control);
    await control.press('Space');
    await expect(control).toHaveAttribute('aria-checked', 'false');

    const disabledGeometry: Array<{ visibleRatio: number; insideSafeArea: boolean }> = [];
    for (let index = 0; index < 10; index += 1) {
      const link = links.nth(index);
      await tabToLink(page, shop, link);
      const geometry = await expectAnnouncement(shop, header, banner, status, link, locale);
      disabledGeometry.push(geometry);
      await expect(shop).toHaveAttribute('data-coverage-fallback', 'false');
    }
    const obscured = disabledGeometry.filter(({ visibleRatio }) => visibleRatio < 0.99);
    expect(obscured.length).toBeGreaterThan(0);
    expect(obscured.every(({ insideSafeArea }) => !insideSafeArea)).toBe(true);
  });
}

for (const locale of locales) {
  test(`${locale.route} the message follows a scroll that ends after the focus`, async ({
    page,
  }) => {
    const { shop, header, banner, links, control, status } = await loadLab(page, locale);
    const link = links.nth(4);
    await control.focus();
    for (let index = 0; index <= 4; index += 1) await tabToLink(page, shop, links.nth(index));
    await expectAnnouncement(shop, header, banner, status, link, locale);

    // Put the focused link fully under the header, half under it, and then in the open.
    for (const [hidden, expected] of [
      [1, locale.covered],
      [0.5, locale.partial],
      [-0.5, locale.complete],
    ] as const) {
      await link.evaluate((element, share) => {
        const scroller = element.closest<HTMLElement>('[data-coverage-fallback]')!;
        const bar = scroller.firstElementChild!.getBoundingClientRect();
        const box = element.getBoundingClientRect();
        scroller.scrollTop += box.top - bar.bottom + box.height * share;
      }, hidden);
      await expect(status).toContainText(expected);
      await expectAnnouncement(shop, header, banner, status, link, locale);
    }
  });
}
